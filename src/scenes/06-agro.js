// Plan 6 — Résultats du 3/2 (26,6 s ; chaque réplique reste le temps de la lire) : roulement de tambour, la feuille tombe : AGRO, admise… Les chats sont déçus,
// l'un pleure ; un autre : « Il a manqué d'un poil de chat pour avoir véto ! ». Une vache arrive : « Agro, c'est super
// quand même ! » ; un chat : « C'est super bien d'avoir eu Agro en 3/2 », « C'est déjà une bête à concours ! » ; un petit
// chat : « Non, elle veut soigner les animaux ! ». Le cousin Victor surgit d'un nuage de fumée, en chamane (Shaman
// Victor) : « Tente la 5/2, je l'ai fait pour rentrer à l'ENSTA ! Force à toi, cousine ! », puis repart en fumée. Gros plan sur le chat rockeur : « Il est temps d'activer le groupe
// DaftCat ! ». Et c'est reparti : 3/2 → 5/2.
(function (SX) {
  const P = SX.P3, M = SX.M, GOLD = '#ffd34e';
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const PLEUREUR = 11; // le chat qui pleure (à droite)
  const VACHE = 6.6, PETIT = 14.4, ROCK = 22.3, REPARTI = 25.6; // arrivée de la vache, petit chat, chat rockeur, « c'est reparti »
  const VICTOR = 16.6, DIT = 17.0, PART = 21.85; // le chamane surgit, parle, repart

  // État du plan à l'instant t, commun aux deux scènes de résultats (agro, véto).
  SX.resultatEtat = (id, t) => {
    const e = { tambour: t < 3, humeur: 'attente', vache: false, bulle: null, reparti: false, rock: false, rockeur: false };
    if (id === 'agro') {
      if (t >= 3.4 && t < ROCK) e.humeur = t >= DIT ? 'attente' : 'decu'; // ils écoutent le chamane
      e.vache = t >= VACHE && t < ROCK;
      if (t >= VACHE + 0.5 && t < 9.3) e.bulle = SX.copy.agroVache;
      else if (t >= PETIT && t < DIT) e.bulle = SX.copy.petitChat;
      else if (t >= DIT && t < PART) e.bulle = SX.copy.cousinVictor;
      e.victor = SX.victorEtat(t);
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

  // Le cousin chamane : null hors de son passage ; sinon k (0 : caché, 1 : tout sorti) et l'âge des nuages de fumée.
  SX.victorEtat = (t) => {
    if (t < VICTOR || t >= ROCK) return null;
    const k = Math.min(ease((t - VICTOR - 0.05) / 0.3), 1 - ease((t - PART - 0.05) / 0.35));
    return { k, fumees: [t - VICTOR, t - PART].filter((a) => a >= 0 && a < 0.9) };
  };
  SX.VICTOR_POS = [70, 142, 17]; // centre de la tête (tout sorti) et rayon

  // --- Shaman Victor en 2D (aucune rotation : l'aperçu ignore rotate) ---
  const rgba = (c, a) => `rgba(${parseInt(c.slice(1, 3), 16)},${parseInt(c.slice(3, 5), 16)},${parseInt(c.slice(5, 7), 16)},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  const fill = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, n) => (n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
  const oval = (g, x, y, rx, ry, c, n = 18) => fill(g, [...Array(n).keys()].map((k) => [x + rx * Math.cos(k * 2 * Math.PI / n), y + ry * Math.sin(k * 2 * Math.PI / n)]), c);
  const trait = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, n) => (n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
  const hash = (k) => { const x = Math.sin(k * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const RUNES = [[[0, -1, 0, 1], [0, -0.4, 0.6, -0.9], [0, 0.1, 0.6, -0.4]], [[-0.5, 1, 0, -1, 0.5, 1]], [[0, -1, 0, 1], [0, -1, 0.6, -0.3, 0, 0.3]],
    [[-0.5, -1, 0.5, 1], [0.5, -1, -0.5, 1]], [[0, -1, 0.5, 0, 0, 1, -0.5, 0, 0, -1]], [[-0.4, -1, -0.4, 1], [0.4, -1, 0.4, 1], [-0.4, 0, 0.4, -0.5]]];
  const fumee = (g, x, y, a) => { // bouffée de fumée violette qui gonfle et se dissipe (a : âge, 0 à 0,9 s)
    const f = 1 - a / 0.9;
    for (let i = 0; i < 11; i++) {
      const ang = i * 2.4 + 0.5, d = (6 + 20 * hash(i)) * (0.4 + a * 1.4), r = (5 + 7 * hash(i + 7)) * (0.6 + a * 1.2);
      oval(g, x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.8 - a * 10, r, r * 0.85, rgba(i % 3 ? '#b8b0dc' : '#8a82b8', 0.75 * f), 12);
    }
  };
  SX.chamaneVictor = (g, x, y, R, t, k) => {
    const a = k; // opacité des effets
    // halo bleu qui palpite, runes qui tournent, étincelles
    for (let i = 3; i >= 0; i--) oval(g, x, y - R * 0.2, R * (1.5 + 0.38 * i + 0.08 * Math.sin(t * 4 + i)), R * (1.5 + 0.38 * i + 0.08 * Math.sin(t * 4 + i)), rgba('#5ab4ff', (0.09 + 0.03 * (3 - i)) * a), 24);
    RUNES.forEach((ru, i) => {
      const ang = t * 0.9 + i * Math.PI / 3, cx = x + Math.cos(ang) * R * 2.15, cy = y - R * 0.2 + Math.sin(ang) * R * 1.9, s = R * 0.22;
      for (const st of ru) { const pts = []; for (let n = 0; n < st.length; n += 2) pts.push([cx + st[n] * s, cy + st[n + 1] * s]); trait(g, pts, rgba('#a8e4ff', a * (0.6 + 0.4 * Math.sin(t * 5 + i))), 1); }
    });
    for (let i = 0; i < 12; i++) {
      const ph = (t * 0.7 + hash(i)) % 1, sx = x + (hash(i + 3) - 0.5) * R * 4.4, sy = y + R * 1.2 - ph * R * 3.6, s = 1.6 * Math.sin(Math.PI * ph);
      fill(g, [[sx, sy - s * 2], [sx + s * 0.5, sy - s * 0.5], [sx + s * 2, sy], [sx + s * 0.5, sy + s * 0.5], [sx, sy + s * 2], [sx - s * 0.5, sy + s * 0.5], [sx - s * 2, sy], [sx - s * 0.5, sy - s * 0.5]], rgba(i % 3 ? '#d8f4ff' : '#ffe07a', a));
    }
    // sweat à capuche : épaules, capuche derrière la tête, cordons
    fill(g, [[x - R * 2.3, SX.H + 2], [x - R * 1.6, y + R * 1.25], [x - R * 0.5, y + R * 0.95], [x + R * 0.5, y + R * 0.95], [x + R * 1.6, y + R * 1.25], [x + R * 2.3, SX.H + 2]], '#3e4b5e');
    fill(g, [[x - R * 0.42, y + R * 0.95], [x, y + R * 1.6], [x + R * 0.42, y + R * 0.95]], '#2c3646'); // encolure
    oval(g, x, y + R * 0.15, R * 1.22, R * 1.18, '#34404f');
    for (const s of [-1, 1]) trait(g, [[x + s * R * 0.28, y + R * 1.1], [x + s * R * 0.3, y + R * 2.0]], '#e8e4da', 1);
    // bâton à grelots, tenu à droite, sphère bleue au sommet
    const bx = x + R * 1.55, sw = Math.sin(t * 7) * 0.12;
    trait(g, [[bx + R * 0.2, SX.H + 2], [bx - R * 0.1, y - R * 1.7]], '#7a4a22', 2.4);
    trait(g, [[bx - R * 0.1, y - R * 1.7], [bx - R * 0.35, y - R * 2.0], [bx + R * 0.15, y - R * 2.1]], '#5a3416', 1.4);
    for (let i = 0; i < 3; i++) { const by = y - R * (1.45 - i * 0.18), hx = bx - R * 0.05 + (i - 1) * R * 0.35 + Math.sin(t * 9 + i) * 1.5; trait(g, [[bx - R * 0.08, y - R * 1.6], [hx, by]], '#c9a14a', 0.6); oval(g, hx, by + 1.2, 1.6, 1.6, '#ffd34e', 8); }
    for (let i = 2; i >= 0; i--) oval(g, bx - R * 0.1, y - R * 1.95, R * (0.22 + 0.2 * i) * (1 + sw), R * (0.22 + 0.2 * i) * (1 + sw), i ? rgba('#5ab4ff', 0.25 * a) : '#bfe8ff', 12);
    oval(g, bx + R * 0.05, y + R * 1.45, R * 0.24, R * 0.3, '#ecc6a8', 10); // main sur le bâton
    // coiffe à plumes (derrière la tête)
    for (let i = 0; i < 7; i++) {
      const ang = -Math.PI / 2 + (i - 3) * 0.27, L = R * (1.15 + 0.2 * (1 - Math.abs(i - 3) / 3)), ox = x + Math.cos(ang) * R * 0.55, oy = y - R * 0.55 + Math.sin(ang) * R * 0.3;
      const ux = Math.cos(ang), uy = Math.sin(ang), px = -uy, py = ux, w = R * 0.16, c = ['#f4f1ea', '#e0b040', '#3a7bd5', '#c0392b'][i % 4];
      fill(g, [[ox, oy], [ox + ux * L * 0.5 + px * w, oy + uy * L * 0.5 + py * w], [ox + ux * L, oy + uy * L], [ox + ux * L * 0.5 - px * w, oy + uy * L * 0.5 - py * w]], c);
      fill(g, [[ox + ux * L * 0.78 + px * w * 0.6, oy + uy * L * 0.78 + py * w * 0.6], [ox + ux * L, oy + uy * L], [ox + ux * L * 0.78 - px * w * 0.6, oy + uy * L * 0.78 - py * w * 0.6]], '#2a2430');
      trait(g, [[ox, oy], [ox + ux * L * 0.85, oy + uy * L * 0.85]], 'rgba(40,30,30,0.5)', 0.5);
    }
    // cheveux mi-longs (masse arrière jusqu'à la mâchoire), cou, visage fin aux joues creuses
    const H = '#6b4a2e';
    fill(g, [[x - R * 0.95, y - R * 0.2], [x - R * 0.9, y - R * 0.8], [x - R * 0.4, y - R * 1.08], [x + R * 0.4, y - R * 1.08], [x + R * 0.9, y - R * 0.8], [x + R * 0.95, y - R * 0.2], [x + R * 1.0, y + R * 0.55], [x + R * 0.7, y + R * 0.8], [x + R * 0.6, y + R * 0.3], [x - R * 0.6, y + R * 0.3], [x - R * 0.7, y + R * 0.8], [x - R * 1.02, y + R * 0.5]], H);
    fill(g, [[x - R * 0.2, y + R * 0.6], [x + R * 0.2, y + R * 0.6], [x + R * 0.22, y + R * 1.05], [x - R * 0.22, y + R * 1.05]], '#dfb898');
    const face = []; for (let n = 0; n < 20; n++) { const u = n * 2 * Math.PI / 20, sn = Math.sin(u); face.push([x + Math.cos(u) * R * 0.7 * (sn > 0 ? 1 - 0.35 * sn * sn : 1), y + R * 0.02 + sn * R * (sn > 0 ? 0.92 : 0.95)]); }
    fill(g, face, '#f0cfb4');
    for (const s of [-1, 1]) fill(g, [[x + s * R * 0.62, y + R * 0.12], [x + s * R * 0.4, y + R * 0.3], [x + s * R * 0.38, y + R * 0.55], [x + s * R * 0.52, y + R * 0.52]], '#dcb294'); // joues creuses
    // frange en bataille, mèches qui débordent
    fill(g, [[x - R * 0.78, y - R * 0.3], [x - R * 0.72, y - R * 0.75], [x, y - R * 0.98], [x + R * 0.72, y - R * 0.75], [x + R * 0.78, y - R * 0.3], [x + R * 0.55, y - R * 0.5], [x + R * 0.42, y - R * 0.22], [x + R * 0.25, y - R * 0.5],
      [x + R * 0.05, y - R * 0.28], [x - R * 0.12, y - R * 0.52], [x - R * 0.32, y - R * 0.25], [x - R * 0.48, y - R * 0.5], [x - R * 0.62, y - R * 0.2]], H);
    for (const [u, v, du, dv] of [[-0.6, -0.85, -0.35, -0.3], [0.1, -1.0, 0.1, -0.35], [0.55, -0.9, 0.35, -0.25], [-0.95, 0.1, -0.25, 0.35], [0.95, 0.15, 0.25, 0.3]]) fill(g, [[x + (u - 0.1) * R, y + v * R], [x + (u + du) * R, y + (v + dv) * R], [x + (u + 0.12) * R, y + (v + 0.05) * R]], H);
    // bandeau de la coiffe (zigzag)
    fill(g, [[x - R * 0.8, y - R * 0.62], [x + R * 0.8, y - R * 0.62], [x + R * 0.78, y - R * 0.46], [x - R * 0.78, y - R * 0.46]], '#c0392b');
    const zz = []; for (let n = 0; n <= 8; n++) zz.push([x - R * 0.72 + n * R * 0.18, y - R * (n % 2 ? 0.5 : 0.58)]); trait(g, zz, '#ffd34e', 0.8);
    // lunettes de geek (grosses montures noires, verres teintés de bleu), yeux bleus
    for (const s of [-1, 1]) {
      const ex = x + s * R * 0.3, ey = y - R * 0.05;
      oval(g, ex, ey + R * 0.02, R * 0.12, R * 0.08, '#ffffff', 10);
      oval(g, ex + s * R * 0.01 + R * 0.02, ey + R * 0.02, R * 0.075, R * 0.075, '#3f8fe0', 10);
      oval(g, ex + R * 0.02, ey + R * 0.02, R * 0.035, R * 0.035, '#14202e', 8);
      oval(g, ex - R * 0.02, ey - R * 0.01, R * 0.02, R * 0.02, '#ffffff', 6);
      fill(g, [[ex - R * 0.24, ey - R * 0.15], [ex + R * 0.24, ey - R * 0.15], [ex + R * 0.24, ey + R * 0.17], [ex - R * 0.24, ey + R * 0.17]], 'rgba(140,210,255,0.22)');
      trait(g, [[ex - R * 0.24, ey - R * 0.15], [ex + R * 0.24, ey - R * 0.15], [ex + R * 0.24, ey + R * 0.17], [ex - R * 0.24, ey + R * 0.17], [ex - R * 0.24, ey - R * 0.15]], '#151518', 1.3);
      trait(g, [[ex - R * 0.16, ey - R * 0.26], [ex + R * 0.16, ey - R * 0.29]], '#5a3c24', 0.9); // sourcils
      trait(g, [[ex + s * R * 0.24, ey - R * 0.08], [x + s * R * 0.7, ey - R * 0.12]], '#151518', 1); // branches
    }
    trait(g, [[x - R * 0.06, y - R * 0.12], [x + R * 0.06, y - R * 0.12]], '#151518', 1.2); // pont
    trait(g, [[x, y + R * 0.15], [x + R * 0.06, y + R * 0.32], [x - R * 0.02, y + R * 0.34]], '#c99a7c', 0.8); // nez
    trait(g, [[x - R * 0.2, y + R * 0.5], [x - R * 0.07, y + R * 0.58], [x + R * 0.08, y + R * 0.58], [x + R * 0.22, y + R * 0.48]], '#8a4a3a', 1); // sourire
    // peintures de chamane sur les joues
    for (const s of [-1, 1]) for (let n = 0; n < 2; n++) trait(g, [[x + s * R * 0.4, y + R * (0.24 + n * 0.1)], [x + s * R * 0.56, y + R * (0.22 + n * 0.1)]], '#3a7bd5', 0.8);
  };

  SX.defineScene({
    id: 'agro', order: 6, duration: 26.6,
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
          if (E.victor) { // Shaman Victor surgit de la fumée par la gauche, parle, puis repart en fumée
            const [X, Y, R] = SX.VICTOR_POS, V = E.victor, x = X - (1 - V.k) * 3.2 * R;
            if (V.k > 0) SX.chamaneVictor(g2, x, Y, R, t, V.k);
            if (V.k > 0.6) SX.text(g2, SX.copy.chamane, x, Y + R * 1.55, { align: 'center', color: '#bfe8ff', shadow: '#0b1a33' });
            for (const a of V.fumees) fumee(g2, X - R * 0.6, Y + R * 0.2, a);
            if (E.bulle === SX.copy.cousinVictor) SX.bulle(g2, E.bulle, 58, 78, X + R * 0.9, Y - R * 1.0, Math.floor((t - DIT) * 30));
          }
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
      cue(api, 'agro:magie', t, VICTOR, 'magie');
      cue(api, 'agro:pouf', t, PART, 'pouf');
      cue(api, 'agro:daftcat', t, ROCK + 0.05, 'riff');
      cue(api, 'agro:cinq', t, REPARTI + 0.2, 'power');
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
