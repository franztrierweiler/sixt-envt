// Scène des résultats de concours, commune au 3/2 (Agro) et au 5/2 (véto) : Sixtine au milieu, sous un projecteur ;
// tout autour, plus de vingt chats et trois chiens passent la tête par les bords de l'écran et attendent la réponse.
// Un chat roux, sur son tabouret, fait un roulement de tambour (3 s) qui accélère, baguettes alternées, puis cymbale ; puis la feuille de résultats tombe. SX.resultat(g, t, api, o) dessine le décor ;
// o.humeur(i) donne l'expression de la tête i ; o.extra(g, t, cam) ajoute les éléments propres à chaque plan.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  // Pelages 2D : fond, marques (oreilles, rayures), museau, yeux.
  const PELAGES = {
    bridget: { c: '#efe3cc', k: '#7d7a80', m: '#f8f2e6', e: '#6fb6e8', rayures: false }, // lynx point : crème et gris, yeux bleus
    bebe: { c: '#7a5a3a', k: '#3b2a1c', m: '#f4efe6', e: '#c8b440', rayures: true }, // tigrée brune, poitrail blanc
  };
  const GENERIQUES = [
    { c: '#e08a3c', k: '#a8571e', m: '#f6e6cc', e: '#7fbf4a', rayures: true }, { c: '#2a2a2e', k: '#141416', m: '#2a2a2e', e: '#e0c040', rayures: false },
    { c: '#9aa0a8', k: '#5c626b', m: '#e9ecef', e: '#e0a030', rayures: true }, { c: '#f4f1ea', k: '#e8a0a8', m: '#ffffff', e: '#5aa0e0', rayures: false },
    { c: '#c9a46a', k: '#8a6a3a', m: '#f2e8d6', e: '#8fc050', rayures: true }, { c: '#3a3a3e', k: '#f4f1ea', m: '#f4f1ea', e: '#7fbf4a', rayures: false },
    { c: '#d8c0a0', k: '#6b4a32', m: '#f4ece0', e: '#5aa0e0', rayures: false }, { c: '#b0622a', k: '#5a2e12', m: '#f0d8b8', e: '#d0b030', rayures: true },
  ];
  const CHIENS = {
    nash: { c: '#c9a16b', k: '#1e1a18', m: '#1e1a18', e: '#3a2412', collier: '#d23a3a' }, // berger fauve, museau noir
    golden: { c: '#e2b866', k: '#b8893e', m: '#f0d6a0', e: '#3a2412', collier: '#2f6fb0' },
    colley: { c: '#24242a', k: '#24242a', m: '#f4f1ea', e: '#5a3a1a', collier: '#3ecf5a' },
  };

  // Têtes : 8 à gauche, 8 à droite, 9 en bas ; elles regardent vers Sixtine.
  const TETES = (() => {
    const T = [], add = (x, y, r, kind, who) => T.push({ x, y, r, kind, who, a: Math.atan2(SX.H * 0.55 - y, SX.W / 2 - x) - Math.PI / 2 });
    const dogs = { 'g3': 'golden', 'd5': 'colley', 'b2': 'nash' }, cats = { 'b4': 'bridget', 'b6': 'bebe' };
    for (let k = 0; k < 8; k++) { const id = 'g' + k; dogs[id] ? add(10 + (k % 2) * 12, 22 + k * 19, 14, 'chien', dogs[id]) : add(8 + (k % 2) * 14, 20 + k * 19, 10 + (k % 3) * 1.5, 'chat', k); }
    for (let k = 0; k < 8; k++) { const id = 'd' + k; dogs[id] ? add(SX.W - 10 - (k % 2) * 12, 26 + k * 18, 14, 'chien', dogs[id]) : add(SX.W - 8 - ((k + 1) % 2) * 14, 24 + k * 18, 10 + ((k + 1) % 3) * 1.5, 'chat', k + 8); }
    for (let k = 0; k < 9; k++) {
      const id = 'b' + k, x = 58 + k * 25.5, y = SX.H - 4 + (k % 2) * 3;
      dogs[id] ? add(x, y - 2, 15, 'chien', dogs[id]) : add(x, y, k === 7 ? 8 : 11 + (k % 3), 'chat', cats[id] || k + 16);
    }
    return T;
  })();
  SX.resultatTetes = () => TETES;
  // Temps de lecture d'une réplique (s) : la bulle reste au moins ce temps, frappe des lettres comprise.
  SX.lecture = (s) => Math.max(1.4, 0.4 + s.length / 17);
  SX.RESULTAT_PETIT_CHAT = 23;
  // Répliques des animaux (indice de la tête, début, fin) : Bridget s'impatiente pendant le roulement ; en véto,
  // Bébé-chat puis Nash fêtent l'admission. Les bulles de la vache et du petit chat (Agro) sont dans 06-agro.js.
  const BULLES = {
    agro: [{ tete: 20, de: 1.0, a: 2.8, texte: () => SX.copy.alorsAlors }, { tete: 5, de: 3.8, a: 7.0, texte: () => SX.copy.poilDeChat },
      { tete: 10, de: 9.3, a: 12.0, texte: () => SX.copy.agroSuper }, { tete: 10, de: 12.0, a: 14.4, texte: () => SX.copy.dejaBete }],
    veto: [{ tete: 20, de: 1.0, a: 2.8, texte: () => SX.copy.alorsAlors }, { tete: 22, de: 4.3, a: 5.9, texte: () => SX.copy.elleLaFait }, { tete: 18, de: 6.0, a: 7.8, texte: () => SX.copy.ouaf }],
  };
  SX.resultatBulles = (id, t) => (BULLES[id] || []).filter((b) => t >= b.de && t < b.a); // le petit chat du bas, à droite, qui répond à la vache

  const mixC = (a, b, k) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  // --- dessin 2D des têtes (rotation calculée à la main : l'aperçu ignore rotate) ---
  function head(g, h, i, mood, t) {
    const dance = mood === 'danse', bob = dance ? Math.sin(t * 9 + i * 1.3) * 3 : Math.sin(t * 2 + i) * 0.8;
    const a = h.a + (dance ? Math.sin(t * 7 + i) * 0.35 : 0), ca = Math.cos(a), sa = Math.sin(a), r = h.r;
    const ox = h.x - sa * bob, oy = h.y + ca * bob - (dance ? Math.abs(Math.sin(t * 9 + i)) * 2 : 0);
    const T = (u, v) => [ox + (u * ca - v * sa) * r, oy + (u * sa + v * ca) * r]; // u : à droite, v : vers le bas, en rayons
    const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, n) => { const q = T(p[0], p[1]); n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); };
    const oval = (cu, cv, ru, rv, c, n = 14) => poly([...Array(n).keys()].map((k) => [cu + ru * Math.cos(k * 2 * Math.PI / n), cv + rv * Math.sin(k * 2 * Math.PI / n)]), c);
    const line = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, n) => { const q = T(p[0], p[1]); n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); };
    const sad = mood === 'decu' || mood === 'pleure', happy = dance;
    if (h.kind === 'chat') {
      const p = PELAGES[h.who] || GENERIQUES[h.who % GENERIQUES.length];
      // pattes agrippées au bord, puis oreilles (couchées quand le chat est déçu)
      oval(-0.55, 0.95, 0.28, 0.2, p.c, 8); oval(0.55, 0.95, 0.28, 0.2, p.c, 8);
      for (const s of [-1, 1]) {
        const e = sad ? [[s * 0.45, -0.55], [s * 1.25, -0.45], [s * 0.85, -0.2]] : [[s * 0.3, -0.7], [s * 0.85, -1.35], [s * 0.95, -0.35]];
        poly(e, p.c); poly([[e[0][0] * 0.8 + e[1][0] * 0.2, e[0][1] * 0.8 + e[1][1] * 0.2 + 0.1], [e[1][0] * 0.85 + e[2][0] * 0.15, e[1][1] * 0.85 + e[2][1] * 0.15 + 0.15], [e[2][0] * 0.8 + e[0][0] * 0.2, e[2][1] * 0.8 + e[0][1] * 0.2]], h.who === 'bridget' ? p.k : '#e89aa8');
      }
      for (const s of [-1, 1]) poly([[s * 0.8, -0.2], [s * 1.12, 0.12], [s * 0.92, 0.2], [s * 1.08, 0.42], [s * 0.78, 0.5]], p.c); // bajoues en touffes
      oval(0, 0, 1, 0.88, p.c); // tête
      oval(-0.25, -0.45, 0.45, 0.3, mixC(p.c, '#ffffff', 0.12), 10); // reflet du pelage sur le front
      if (p.rayures) { // « M » du tigré sur le front, rayures des joues
        line([[-0.32, -0.42], [-0.16, -0.7], [0, -0.48], [0.16, -0.7], [0.32, -0.42]], p.k, 0.9 * r / 10);
        for (const s of [-1, 1]) for (const v of [0.02, 0.18]) line([[s * 0.98, v], [s * 0.72, v + 0.04]], p.k, 0.8 * r / 10);
      }
      if (h.who === 'bridget') oval(0, 0.25, 0.62, 0.55, '#9a96a0', 12); // masque gris du lynx point
      oval(0, 0.42, 0.5, 0.36, p.m, 12); // museau
      // yeux selon l'humeur
      for (const s of [-1, 1]) {
        const ex = s * 0.38, ey = -0.08;
        if (happy) line([[ex - 0.2, ey + 0.06], [ex, ey - 0.12], [ex + 0.2, ey + 0.06]], '#1a1418', 1.1); // yeux plissés de joie
        else if (mood === 'pleure') { line([[ex - 0.2, ey - 0.04], [ex, ey + 0.08], [ex + 0.2, ey - 0.04]], '#1a1418', 1); }
        else if (mood === 'decu') { oval(ex, ey + 0.04, 0.17, 0.12, p.e, 8); poly([[ex - 0.22, ey - 0.12], [ex + 0.22, ey - 0.12], [ex + 0.22, ey + 0.02], [ex - 0.22, ey + 0.02]], p.c); line([[ex - s * 0.2, ey - 0.22], [ex + s * 0.18, ey - 0.12]], '#1a1418', 0.7); }
        else if (mood === 'clin' && s > 0 && (h.clin || 0) > 0) { const k = h.clin; oval(ex, ey, 0.23, 0.25 * (1 - k) + 0.03, '#1a1418', 10); if (k < 0.8) oval(ex, ey, 0.2, 0.22 * (1 - k), p.e, 10); line([[ex - 0.22, ey - 0.02 + 0.1 * k], [ex, ey + 0.08 * k], [ex + 0.22, ey - 0.02 + 0.1 * k]], '#1a1418', 1.2); } // clin d'œil
        else { oval(ex, ey, 0.23, 0.25, '#1a1418', 10); oval(ex, ey, 0.2, 0.22, p.e, 10); oval(ex, ey + 0.02, 0.08, 0.18, '#141014', 8); oval(ex - 0.07, ey - 0.09, 0.06, 0.06, '#ffffff', 6); oval(ex + 0.06, ey + 0.08, 0.03, 0.03, '#ffffff', 4); } // grands yeux cernés, deux reflets
      }
      poly([[-0.11, 0.23], [0.11, 0.23], [0, 0.35]], '#e47c8a'); oval(-0.03, 0.255, 0.035, 0.02, '#ffc2cc', 5); // nez, reflet
      line([[0, 0.35], [0, 0.43]], '#3a2a2a', 0.5);
      for (const s of [-1, 1]) for (const [u, v] of [[0.2, 0.4], [0.28, 0.46], [0.2, 0.5]]) oval(s * u, v, 0.025, 0.025, mixC(p.m, '#000000', 0.35), 4); // points des moustaches
      if (happy) oval(0, 0.5, 0.16, 0.14, '#7a2a3a', 10);
      else if (sad) line([[-0.18, 0.56], [0, 0.46], [0.18, 0.56]], '#3a2a2a', 0.7);
      else if (mood === 'clin') line([[-0.24, 0.42], [-0.1, 0.52], [0, 0.46], [0.1, 0.52], [0.24, 0.42]], '#3a2a2a', 0.8); // sourire discret
      else line([[-0.16, 0.44], [-0.08, 0.5], [0, 0.42], [0.08, 0.5], [0.16, 0.44]], '#3a2a2a', 0.6);
      for (const s of [-1, 1]) for (const d of [-0.08, 0.06]) line([[s * 0.3, 0.38 + d], [s * 1.05, 0.3 + d * 2.2]], 'rgba(255,255,255,0.75)', 0.35); // moustaches
      if (mood === 'pleure') for (const s of [-1, 1]) { // ruisseaux de larmes
        const L = 0.4 + ((t * 1.5) % 1) * 0.5;
        line([[s * 0.38, 0], [s * 0.42, L], [s * 0.5, L + 0.25]], '#7fd6ff', 1.1);
        oval(s * 0.5, L + 0.35 + ((t * 2) % 1) * 0.4, 0.07, 0.1, '#7fd6ff', 6);
      }
    } else {
      const p = CHIENS[h.who];
      oval(-0.55, 1.0, 0.3, 0.2, p.c, 8); oval(0.55, 1.0, 0.3, 0.2, p.c, 8); // pattes
      for (const s of [-1, 1]) poly(sad ? [[s * 0.6, -0.6], [s * 1.15, -0.1], [s * 1.0, 0.6], [s * 0.75, 0.1]] : [[s * 0.55, -0.75], [s * 1.2, -0.45], [s * 1.15, 0.35], [s * 0.8, 0.05]], p.k); // oreilles tombantes
      oval(0, 0, 0.92, 0.95, p.c);
      oval(-0.22, -0.45, 0.42, 0.3, mixC(p.c, '#ffffff', 0.12), 10); // reflet du poil
      if (h.who === 'colley') poly([[-0.12, -0.95], [0.12, -0.95], [0.2, 0.3], [-0.2, 0.3]], '#f4f1ea'); // liseré blanc
      oval(0, 0.45, 0.5, 0.4, p.m, 12); // museau
      for (const s of [-1, 1]) {
        if (happy) line([[s * 0.35 - 0.18, -0.12], [s * 0.35, -0.28], [s * 0.35 + 0.18, -0.12]], '#1a1418', 1.1);
        else { oval(s * 0.35, -0.18, 0.15, sad ? 0.09 : 0.16, '#f4efe6', 8); oval(s * 0.35, -0.16, 0.09, sad ? 0.06 : 0.1, p.e, 8); oval(s * 0.35 - 0.03, -0.2, 0.035, 0.035, '#ffffff', 5); }
        line(sad ? [[s * 0.2, -0.34], [s * 0.5, -0.4]] : [[s * 0.22, -0.38], [s * 0.48, -0.36]], mixC(p.c, '#000000', 0.45), 0.9 * r / 14); // sourcils
      }
      oval(0, 0.3, 0.2, 0.14, '#141014', 8); oval(-0.06, 0.26, 0.06, 0.035, '#6a6670', 5); // truffe, reflet
      line([[0, 0.42], [0, 0.55], [-0.15, 0.62]], '#2a1a1a', 0.6); line([[0, 0.55], [0.15, 0.62]], '#2a1a1a', 0.6);
      if (!sad) oval(0, 0.78, 0.15, happy ? 0.28 : 0.18, '#e47c8a', 8); // langue (halète)
      poly([[-0.6, 0.78], [0.6, 0.78], [0.55, 0.9], [-0.55, 0.9]], p.collier);
    }
  }

  // Bulle de dialogue de bande dessinée : texte réparti sur des lignes d'au plus maxW, centré en (x, y) ; coins arrondis,
  // contour sombre, pointe vers (tx, ty) partant du bord le plus proche. n : nombre de lettres déjà « dites ». Le
  // cadre est calculé sur le texte entier, il ne bouge pas pendant la frappe. Retourne [x0, y0, w, h].
  // Tête 2D isolée (gros plans) : h { kind, who, x, y, r, a, clin } ; humeurs : 'attente', 'danse', 'decu', 'pleure', 'clin'.
  SX.teteAnimal = (g, h, mood, t) => head(g, h, 0, mood, t);
  SX.PELAGES = PELAGES;

  SX.bulleLignes = (s, maxW) => {
    const out = [];
    const mots = s.split(' ').reduce((m, w) => (/^[!?:;»]+$/.test(w) && m.length ? (m[m.length - 1] += ' ' + w, m) : (m.push(w), m)), []); // « ! » et « ? » restent avec le mot précédent
    for (const w of mots) { const cur = out[out.length - 1]; if (cur !== undefined && SX.textWidth(cur + ' ' + w) <= maxW) out[out.length - 1] = cur + ' ' + w; else out.push(w); }
    return out;
  };
  SX.bulle = (g, s, x, y, tx, ty, n = Infinity) => {
    const L = SX.bulleLignes(s, 120), LH = 9, w = Math.max(...L.map((l) => SX.textWidth(l))) + 18, h = L.length * LH + 8;
    const x0 = Math.max(2, Math.min(SX.W - w - 2, x - w / 2)), y0 = Math.max(2, Math.min(SX.H - h - 2, y - h / 2)), R = 5;
    const down = ty > y0 + h / 2, bx = Math.max(x0 + R + 6, Math.min(x0 + w - R - 6, tx)), ey = down ? y0 + h : y0;
    const pts = [];
    const corner = (cx, cy, a0) => { for (let k = 0; k <= 6; k++) { const a = a0 + k * Math.PI / 12; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } };
    corner(x0 + w - R, y0 + R, -Math.PI / 2); // haut droit
    corner(x0 + w - R, y0 + h - R, 0); // bas droit
    if (down) pts.push([bx + 4, ey], [tx, ty], [bx - 3, ey]);
    corner(x0 + R, y0 + h - R, Math.PI / 2); // bas gauche
    corner(x0 + R, y0 + R, Math.PI); // haut gauche
    if (!down) pts.push([bx - 4, ey], [tx, ty], [bx + 3, ey]);
    g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.fillStyle = '#ffffff'; g.fill();
    g.strokeStyle = '#1a1423'; g.lineWidth = 1; g.stroke();
    let left = n;
    L.forEach((l, k) => { if (left <= 0) return; SX.text(g, l.slice(0, left), x0 + w / 2, y0 + 5 + k * LH, { align: 'center', color: '#1a1423' }); left -= l.length + 1; });
    return [x0, y0, w, h];
  };

  // Roulement de tambour : coups alternés (main gauche, main droite) qui accélèrent jusqu'à 2,85 s, puis cymbale à
  // 2,95 s. Les mêmes instants servent au bruitage et aux baguettes.
  const COUPS = (() => { const out = []; for (let t = 0.15; t < 2.85;) { out.push(t); t += 0.17 - 0.125 * Math.min(1, t / 2.6); } return out; })();
  const CRASH = 2.95;
  SX.roulementCoups = () => COUPS;
  SX.ROULEMENT_CRASH = CRASH;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  // Hauteur des baguettes [gauche, droite] : 0 sur la peau, 1 levée.
  SX.baguettes = (t) => {
    if (t >= CRASH - 0.06 && t < CRASH + 0.2) return [clamp((CRASH - t) / 0.06), clamp((CRASH - t) / 0.06)].map((v) => (t >= CRASH ? clamp((t - CRASH) / 0.2) * 0.3 : v));
    return [0, 1].map((h) => {
      let last = -1, next = Infinity;
      for (let i = h; i < COUPS.length; i += 2) { if (COUPS[i] <= t) last = COUPS[i]; else { next = COUPS[i]; break; } }
      return Math.min(last < 0 ? 1 : clamp((t - last) / 0.08), clamp((next - t) / 0.06));
    });
  };
  // Le chat batteur : roux, assis sur un tabouret derrière sa batterie, la tête bien au-dessus des fûts.
  const BATTEUR = { x: -1.15, z: 0.08, y: 0.42, s: 2.6, cat: 2 };
  BATTEUR.tete = BATTEUR.y + 0.3 * BATTEUR.s;
  SX.BATTEUR = BATTEUR;
  const seg = (a, b, r0, r1, c) => { // cylindre de a à b
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
    return P.transform(P.cyl(0, 0, r0, r1, 0, L, c, 6), { rx: Math.asin(d[2] / L), rz: Math.atan2(-d[0], d[1]), t: a });
  };
  function batteur(t, dx) {
    const B = BATTEUR, x = B.x + dx, pal = M.catPalette(B.cat), [lg, ld] = SX.baguettes(t), DS = 1.3, DZ = 0.45, KX = x + 0.15;
    const parts = [
      P.transform(M.drums(0, { sticks: false }), { s: DS, t: [KX, 0, DZ] }),
      P.cyl(x, B.z, 0.03, 0.03, 0, B.y, '#555', 6), P.cyl(x, B.z, 0.14, 0.14, B.y - 0.05, B.y, '#2a2a2e', 8), // tabouret
      P.transform(M.cat(B.cat, { tail: t * 4 }), { s: B.s, t: [x, B.y, B.z] }),
    ];
    const fut = [[KX - 0.28 * DS, 0.48 * DS + 0.005, DZ + 0.05 * DS], [KX + 0.1 * DS, 0.54 * DS + 0.005, DZ - 0.05 * DS]]; // caisse claire, tom
    [lg, ld].forEach((lift, h) => {
      const sd = h ? 1 : -1, f = fut[h], crash = t >= CRASH - 0.06 && t < CRASH + 0.4;
      const tip = crash && h ? [KX + 0.22 * DS, 0.78 * DS + 0.2 * lift, DZ - 0.05 * DS] : [f[0], f[1] + 0.22 * lift, f[2]]; // cymbale à droite au final
      const paw = [tip[0] - sd * 0.03, tip[1] + 0.05 + 0.06 * lift, tip[2] - 0.17];
      const shoulder = [x + sd * 0.1, B.y + 0.4, B.z + 0.1];
      parts.push(seg(shoulder, paw, 0.035, 0.028, pal.c), M.ell(paw, 0.035, 0.03, 0.04, pal.w, 5)); // bras, patte
      const dir = [tip[0] - paw[0], tip[1] - paw[1], tip[2] - paw[2]], L = Math.hypot(...dir);
      parts.push(seg(paw, [paw[0] + dir[0] / L * (L + 0.03), paw[1] + dir[1] / L * (L + 0.03), paw[2] + dir[2] / L * (L + 0.03)], 0.012, 0.009, '#efdcb0')); // baguette
    });
    return P.merge(...parts);
  }

  // Gros plan 2D du chat rockeur (u : secondes depuis son entrée) : blouson clouté, lunettes noires, crête rouge,
  // guitare ; il annonce les DaftCat dans une bulle.
  SX.rockeurGrosPlan = (g, u, texte) => {
    const k = ease(u / 0.3), x = 196, y = 112, r = 30 + 22 * k, t = u;
    g.fillStyle = '#140f22'; g.fillRect(0, 0, SX.W, SX.H);
    [['rgba(255,90,209,0.22)', -1], ['rgba(127,214,255,0.22)', 1]].forEach(([c, s]) => { // projecteurs qui balaient
      const a = s * (0.35 + 0.25 * Math.sin(u * 3 + s)), bx = x + s * 90;
      g.fillStyle = c; g.beginPath(); g.moveTo(bx - 6, 0); g.lineTo(bx + 6, 0); g.lineTo(x + Math.tan(a) * 200 + 40, SX.H); g.lineTo(x + Math.tan(a) * 200 - 40, SX.H); g.closePath(); g.fill();
    });
    g.fillStyle = '#1b1b20'; g.beginPath(); g.moveTo(x - r * 1.7, SX.H); g.lineTo(x - r * 1.15, y + r * 0.7); g.lineTo(x + r * 1.15, y + r * 0.7); g.lineTo(x + r * 1.7, SX.H); g.closePath(); g.fill(); // blouson
    g.fillStyle = '#34343c'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * 0.25, y + r * 0.75); g.lineTo(x + s * r * 0.95, y + r * 0.72); g.lineTo(x + s * r * 0.5, SX.H); g.closePath(); g.fill(); } // revers
    g.fillStyle = '#d8dce4'; for (let n = 0; n < 6; n++) for (const s of [-1, 1]) g.fillRect(x + s * r * (0.7 + 0.1 * n) - 0.8, y + r * (0.95 + 0.12 * n), 1.6, 1.6); // clous
    g.strokeStyle = '#7a4a22'; g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(x - r * 1.4, SX.H - 4); g.lineTo(x - r * 2.4, y - r * 0.2); g.stroke(); // manche de guitare
    g.fillStyle = '#2a2a2e'; g.fillRect(x - r * 2.55, y - r * 0.45, r * 0.3, r * 0.35);
    const h = { x, y, r, kind: 'chat', who: 5, a: Math.sin(u * 5) * 0.05 };
    head(g, h, 0, 'attente', t);
    const ca = Math.cos(h.a), sa = Math.sin(h.a), oy = y + Math.sin(t * 2) * 0.8, ox = x - sa * Math.sin(t * 2) * 0.8;
    const T = (a, b) => [ox + (a * ca - b * sa) * r, oy + (a * sa + b * ca) * r];
    const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, n) => { const q = T(p[0], p[1]); n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); };
    for (let n = 0; n < 5; n++) { const a = -0.32 + n * 0.16; poly([[a - 0.08, -0.78], [a + 0.08, -0.78], [a, -1.18 - 0.1 * Math.sin(n * 1.7)]], '#e0323c'); } // crête rouge
    for (const s of [-1, 1]) poly([[s * 0.1, -0.36], [s * 0.7, -0.38], [s * 0.68, 0.06], [s * 0.5, 0.2], [s * 0.2, 0.18], [s * 0.1, 0.04]], '#0c0c10'); // lunettes noires
    poly([[-0.12, -0.3], [0.12, -0.3], [0.12, -0.24], [-0.12, -0.24]], '#0c0c10');
    for (const s of [-1, 1]) poly([[s * 0.24, -0.32], [s * 0.36, -0.32], [s * 0.26, 0.1], [s * 0.18, 0.1]], 'rgba(255,255,255,0.3)'); // reflet
    const e = T(0.88, -0.32); g.strokeStyle = '#ffd34e'; g.lineWidth = 1; g.beginPath(); g.arc(e[0], e[1] + 3, 2, 0, Math.PI * 2); g.stroke(); // anneau à l'oreille
    if (u > 0.25) SX.bulle(g, texte, 92, 40, x - r * 0.9, y - r * 0.6, Math.floor((u - 0.25) * 30));
  };

  const CAM = P.camera([0, 1.05, 4.4], [0, 0.95, 0], 50);
  SX.RESULTAT_CAM = CAM;
  let SIX = null;
  SX.resultat = function (g, t, api, o) {
    // salle sombre, projecteur sur Sixtine, sol
    const bg = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, SX.H) : null;
    if (bg) { bg.addColorStop(0, '#1d1633'); bg.addColorStop(1, '#2e2448'); g.fillStyle = bg; } else g.fillStyle = '#251d3d';
    g.fillRect(0, 0, SX.W, SX.H);
    g.fillStyle = '#34295a'; g.fillRect(0, 118, SX.W, SX.H - 118);
    const spot = o.spot || 'rgba(255,240,200,0.13)';
    g.fillStyle = spot; g.beginPath(); g.moveTo(SX.W / 2 - 10, 0); g.lineTo(SX.W / 2 + 10, 0); g.lineTo(SX.W / 2 + 46, 132); g.lineTo(SX.W / 2 - 46, 132); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,240,200,0.12)'; g.beginPath(); for (let k = 0; k < 20; k++) { const a = k * Math.PI / 10; g.lineTo(SX.W / 2 + 46 * Math.cos(a), 130 + 7 * Math.sin(a)); } g.closePath(); g.fill(); // flaque de lumière
    // 3D : Sixtine, le chat batteur (les 3 premières secondes), puis ce qu'ajoute le plan
    const meshes = [P.transform(o.sixtine || SIX || (SIX = M.sixtine({ outfit: 'sweat', conf: 0.5 })), { t: [0, 0, 0] })];
    const out = ease((t - 3) / 0.5);
    if (out < 1) {
      meshes.push(batteur(t, -out * 2));
    }
    if (o.meshes) meshes.push(...o.meshes(t));
    P.render(g, meshes, CAM, { light: [0.3, 0.8, 0.7], ambient: 0.55 });
    if (out < 1 && !api.still && !api.fired.has(o.id + ':roulement')) { api.fired.add(o.id + ':roulement'); api.audio.sfx('roulement'); }
    // la feuille de résultats tombe à 3 s, tampon aussitôt
    if (t >= 3) {
      const k = ease((t - 3) / 0.25), y = -40 + k * 54, px = SX.W / 2 - 62;
      g.fillStyle = '#00000066'; g.fillRect(px + 3, y + 3, 124, 34);
      g.fillStyle = '#f7f3ea'; g.fillRect(px, y, 124, 34);
      SX.text(g, o.concours, px + 6, y + 5, { color: '#6a6378' });
      SX.text(g, o.ecole, px + 6, y + 17, { scale: 1.4, color: '#2a2430' });
      if (t >= 3.05) {
        const s = t < 3.2 ? 2 : 1, c = o.stamp || '#d23a3a';
        const sw = SX.textWidth(o.admise) + 8, sx = px + 120 - sw;
        g.strokeStyle = c; g.lineWidth = 1; g.strokeRect(sx - s, y + 15 - s, sw + 2 * s, 14 + 2 * s);
        SX.text(g, o.admise, sx + sw / 2, y + 19, { align: 'center', color: c });
        if (!api.still && !api.fired.has(o.id + ':stamp')) { api.fired.add(o.id + ':stamp'); api.audio.sfx('stamp'); }
      }
    }
    if (o.extra) o.extra(g, t, CAM);
    TETES.forEach((h, i) => head(g, h, i, o.humeur(i), t));
    for (const b of SX.resultatBulles(o.id, t)) { // un animal parle : bulle au-dessus de sa tête, côté Sixtine
      const h = TETES[b.tete], bx = h.x + Math.sign(SX.W / 2 - h.x) * 40, by = Math.min(h.y - 30, SX.H - 40);
      SX.bulle(g, b.texte(), bx, by, h.x + Math.sign(SX.W / 2 - h.x) * 4, h.y - h.r - 2, Math.floor((t - b.de) * 30));
    }
    if (o.after) o.after(g, t);
  };
})(globalThis.SX);
