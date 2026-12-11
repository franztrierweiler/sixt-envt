// Rentrées 2024 et 2025 devant Janson. D'abord la gravité du moment (4 s) : Sixtine seule devant la porte, sous l'orage,
// un éclair, musique grave. Puis les chats surgissent : de plus en plus de chats sur le trottoir pour encourager Sixtine.
// 2024 (spé) : 10 chats, 3 brandissent une pancarte, un joue de la batterie. 2025 (5/2) : 25 chats, un riff de guitare,
// Sixtine en « bête à concours » (bandeau rouge, aura dorée, traînées de vitesse, formules en rafale).
(function (SX) {
  const P = SX.P3, M = SX.M;

  // Chats d'une rentrée : position (x, z) sur le trottoir, pose, rôle, graine de la robe. L'allée de la porte (|x| < 0,9)
  // reste libre pour Sixtine.
  SX.rentreeChats = (year) => {
    const list = [];
    if (year === 2024) {
      [-6.2, -5, -3.8, -2.6, -1.5, 1.5, 2.6, 3.8, 5.2, 6.4].forEach((x, k) => list.push({
        x, z: 2.15 + (k % 2) * 0.3, seed: k + 3, pose: [2, 5, 7].includes(k) ? 'paws' : 'sit',
        sign: [2, 5, 7].indexOf(k), role: k === 8 ? 'batterie' : null,
      }));
    } else {
      for (let k = 0; k < 25; k++) {
        const row = k % 2, col = Math.floor(k / 2), x0 = -7 + col * 1.15 + row * 0.55;
        const x = Math.abs(x0) < 0.9 ? x0 + (x0 < 0 ? -0.9 : 0.9) : x0;
        list.push({ x, z: 2.1 + row * 0.5, seed: 20 + k, pose: k % 8 === 1 ? 'paws' : 'sit', sign: k % 8 === 1 ? (k % 3) : -1, role: k === 16 ? 'guitare' : null });
      }
    }
    return list;
  };

  // Gravité du moment : les 4 premières secondes, Sixtine est seule devant la porte, sous l'orage (1 : grave).
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const CHATS_AT = 3.7;
  SX.rentreeGravite = (t) => 1 - ease((t - 3.3) / 0.8);

  function catMeshes(year, t) {
    const out = [];
    if (t < CHATS_AT) return out; // les chats surgissent quand la musique change
    for (const c of SX.rentreeChats(year)) {
      const pop = ease((t - CHATS_AT - SX.hash(c.seed) * 0.4) / 0.25);
      if (pop <= 0) continue;
      const far = (year === 2025 ? Math.abs(c.x) > 1.0 || c.z > 2.4 : Math.abs(c.x) > 3.2 || c.z > 2.4) && c.role === null && c.pose === 'sit'; // chats simplifiés, sauf près de la porte
      const bob = c.pose === 'paws' ? Math.abs(Math.sin(t * 5 + c.seed)) * 0.04 : 0; // les supporters sautillent
      out.push(P.transform(M.cat(c.seed, { tail: t * 3 + c.seed, pose: c.pose, lite: far }), { s: 1.4 * pop, t: [c.x, bob + (1 - pop) * 0.3, c.z] }));
      if (c.role === 'batterie') out.push(P.transform(M.drums(t * 14), { s: 1.1, t: [c.x, 0, c.z + 0.4] }));
      if (c.role === 'guitare') out.push(P.transform(M.guitar(), { rz: 0.5 + Math.sin(t * 16) * 0.05, s: 1.2, t: [c.x - 0.05, 0.2, c.z + 0.16] }));
    }
    return out;
  }

  // Pancartes au-dessus des chats qui ont les pattes levées.
  function signs(g, year, t, cam) {
    if (t < CHATS_AT + 0.4) return;
    for (const c of SX.rentreeChats(year)) {
      if (c.sign < 0) continue;
      const q = P.project([c.x, 0.62 + Math.abs(Math.sin(t * 5 + c.seed)) * 0.04, c.z + 0.05], cam);
      if (!q || q[2] < 0.5) continue;
      const k = Math.min(1.6, 11 / q[2]), str = SX.copy.pancartes[c.sign], w = SX.measure(g, str, { scale: 0.7 * k }) + 4 * k;
      g.fillStyle = '#7a5a3a'; g.fillRect(q[0] - 0.4 * k, q[1], 0.8 * k, 9 * k);
      g.fillStyle = '#fbf6ea'; g.fillRect(q[0] - w / 2, q[1] - 7 * k, w, 7 * k);
      SX.text(g, str, q[0], q[1] - 6.2 * k, { scale: 0.7 * k, align: 'center', color: '#c0392b' });
    }
  }

  // Niveau de « bête à concours » de Sixtine, qui monte de la rentrée 2025 aux résultats de véto.
  SX.BETE = { rentree25: 0.4, chambre52: 0.7, veto: 1 };
  // Aura dorée qui pulse autour d'elle : c centre, h demi-hauteur à l'écran ; plus d'anneaux quand le niveau monte.
  SX.beteAura = (g, t, c, h, niveau = 0.4) => {
    g.save();
    for (let k = 0; k < 2 + Math.round(niveau * 2); k++) {
      const r = h * (0.9 + 0.25 * k + 0.08 * Math.sin(t * 6 + k));
      g.strokeStyle = `rgba(255,211,78,${0.55 - 0.12 * k})`; g.lineWidth = 0.8; g.beginPath();
      g.ellipse ? g.ellipse(c[0], c[1], r * 0.45, r, 0, 0, Math.PI * 2) : g.arc(c[0], c[1], r * 0.6, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  };
  // Bête à concours : aura dorée qui pulse, traînées de vitesse derrière elle.
  function beast(g, t, cam, s) {
    const c = P.project([s.x, s.y + 0.9, s.z], cam), top = P.project([s.x, s.y + 1.8, s.z], cam);
    if (!c || !top) return;
    const h = c[1] - top[1];
    SX.beteAura(g, t, c, h, SX.BETE.rentree25);
    g.save();
    if (s.walk !== undefined) { // traînées horizontales, à l'opposé du mouvement
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.6;
      for (let k = 0; k < 5; k++) { const y = top[1] + h * (0.3 + 0.3 * k); g.beginPath(); g.moveTo(c[0] - 6, y); g.lineTo(c[0] - 6 - 10 - 6 * SX.hash(k + Math.floor(t * 8)), y); g.stroke(); }
    }
    g.restore();
  }

  SX.rentree = function (g, t, api, year) {
    const b = year === 2025;
    SX.janson(g, t, api, {
      year, conf: b ? 1 : 0.55, beast: b && SX.BETE.rentree25, words: b ? SX.copy.formulesRafale : undefined, grave: SX.rentreeGravite(t), fin: 7,
      meshes: (tt) => catMeshes(year, tt),
      overlay: (g2, tt, cam, s) => {
        signs(g2, year, tt, cam);
        if (b && tt > CHATS_AT) beast(g2, tt, cam, s);
        if (b && tt > 4.2) SX.text(g2, SX.copy.bete, SX.W / 2, SX.H - 22, { align: 'center', color: '#ffd34e', shadow: '#5a1a12' });
      },
    });
    const cue = (k, at, n) => { if (!api.still && t >= at && !api.fired.has(year + ':' + k)) { api.fired.add(year + ':' + k); api.audio.sfx(n); } };
    cue('tonnerre', 1.45, 'tonnerre'); // l'éclair, au moment où elle lève les yeux vers la porte
    if (b) cue('riff', CHATS_AT + 0.3, 'riff'); else cue('batterie', CHATS_AT + 0.2, 'roulement');
  };
})(globalThis.SX);
