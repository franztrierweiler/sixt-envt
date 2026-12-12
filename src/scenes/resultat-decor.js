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
    veto: [{ tete: 20, de: 1.0, a: 2.8, texte: () => SX.copy.alorsAlors }, { tete: 22, de: 4.3, a: 6.6, texte: () => SX.copy.elleLaFait }, { tete: 18, de: 6.8, a: 9.6, texte: () => SX.copy.ouaf }],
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
    const L = SX.bulleLignes(s, s.length > 100 ? 170 : 120), LH = 9, w = Math.max(...L.map((l) => SX.textWidth(l))) + 18, h = L.length * LH + 8;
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

  // --- Gros plan du riff (véto) : le chat rockeur joue le riff French house (SX.RIFF_DAFT), 7 s. Tout se calcule à
  // partir de u (s depuis le début du riff) et du tempo : battement, coup de tête, médiator, doigts, cordes. ---
  const fract = (x) => x - Math.floor(x), hash = (k) => fract(Math.sin(k * 12.9898 + 78.233) * 43758.5453);
  const fillPts = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, n) => (n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
  const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0.3, r), 0, Math.PI * 2); g.fill(); };
  const trait = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, n) => (n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
  const membre = (g, a, b, w0, w1, c) => { // segment épais (l'aperçu ignore lineCap) : quadrilatère et articulations rondes
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    fillPts(g, [[a[0] + nx * w0, a[1] + ny * w0], [b[0] + nx * w1, b[1] + ny * w1], [b[0] - nx * w1, b[1] - ny * w1], [a[0] - nx * w0, a[1] - ny * w0]], c);
    disc(g, a[0], a[1], w0, c); disc(g, b[0], b[1], w1, c);
  };
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const BEAMS = ['#ff5ad1', '#7fd6ff', '#ffd34e', '#9b6bff'];
  const rgba = (c, a) => `rgba(${parseInt(c.slice(1, 3), 16)},${parseInt(c.slice(3, 5), 16)},${parseInt(c.slice(5, 7), 16)},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

  // Battement : b en temps depuis le début du riff, ph la phase dans le temps, kick 1 sur la grosse caisse puis
  // décroît, bang la position du coup de tête (1 : tête en bas, sur le temps).
  const bangAt = (b) => { const c = 0.5 + 0.5 * Math.cos(2 * Math.PI * fract(b)); return c * c; };
  SX.riffTemps = (u, bpm) => {
    const b = Math.max(0, u) * bpm / 60, n = Math.floor(b), ph = b - n;
    return { b, n, ph, kick: Math.exp(-ph * 6), bang: bangAt(b), final: b >= SX.RIFF_DAFT.final };
  };
  const EVTS = {};
  const riffNotes = (bpm) => EVTS[bpm] || (EVTS[bpm] = SX.daftRiffEvents(bpm).filter((e) => e.kind === 'guitar'));
  // Note jouée à l'instant u (la dernière attaquée), et la précédente.
  SX.riffNote = (u, bpm) => { const N = riffNotes(bpm); let i = -1; while (i + 1 < N.length && N[i + 1].t <= u) i++; return { e: N[i] || null, prev: N[i - 1] || null, i }; };
  // Case et corde de la note (accord de puissance, fondamentale sur les deux cordes graves).
  const D3 = 146.83;
  const doigte = (f) => { const s = Math.round(12 * Math.log2(f / D3)); return s < 7 ? { fret: 5 + s, corde: 0 } : { fret: s - 2, corde: 1 }; };

  // Danseurs autour du chat rockeur (devant les baffles).
  const DANSEURS = [
    { kind: 'chien', who: 'golden', x: 22, y: 148, r: 13, ph: 0.5 }, { kind: 'chat', who: 'bridget', x: 56, y: 134, r: 12, ph: 0 },
    { kind: 'chat', who: 0, x: 244, y: 150, r: 11, ph: 0.25 }, { kind: 'chat', who: 'bebe', x: 272, y: 134, r: 12, ph: 0.75 },
    { kind: 'chien', who: 'nash', x: 302, y: 150, r: 13, ph: 0 },
  ];
  SX.riffDanseurs = () => DANSEURS;
  function danseur(g, d, b) {
    const p = d.kind === 'chien' ? CHIENS[d.who] : PELAGES[d.who] || GENERIQUES[d.who % GENERIQUES.length];
    const jump = -5 * Math.abs(Math.sin(Math.PI * (b + d.ph))), x = d.x, y = d.y + jump, r = d.r;
    fillPts(g, [...Array(14).keys()].map((k) => [x + r * 0.95 * Math.cos(k * Math.PI / 7), y + r * 1.9 + r * 1.25 * Math.sin(k * Math.PI / 7)]), p.c); // corps
    fillPts(g, [...Array(10).keys()].map((k) => [x + r * 0.5 * Math.cos(k * Math.PI / 5), y + r * 2.0 + r * 0.8 * Math.sin(k * Math.PI / 5)]), p.m); // poitrail
    for (const s of [-1, 1]) { // pattes en l'air, qui s'agitent en alternance
      const w = Math.sin(Math.PI * 2 * (b / 2 + d.ph) + (s > 0 ? Math.PI : 0)), sh = [x + s * r * 0.7, y + r * 1.1], paw = [x + s * r * (1.25 + 0.3 * w), y - r * (1.1 + 0.35 * w)];
      membre(g, sh, paw, r * 0.24, r * 0.2, p.c); disc(g, paw[0], paw[1], r * 0.26, p.m);
    }
    SX.teteAnimal(g, { kind: d.kind, who: d.who, x, y, r, a: 0.15 * Math.sin(Math.PI * (b + d.ph)) }, 'danse', (b + d.ph) * Math.PI / 9);
  }

  function baffle(g, x0, kick) { // pile d'ampli : tête (boutons, voyant), deux caissons à quatre haut-parleurs qui pompent
    const W = 46;
    fillPts(g, [[x0, 90], [x0 + W, 90], [x0 + W, 104], [x0, 104]], '#18181c');
    g.fillStyle = '#c9a54a'; g.fillRect(x0 + 4, 93, W - 8, 1);
    for (let k = 0; k < 6; k++) disc(g, x0 + 8 + k * 6, 99, 1.4, '#d8d8de');
    disc(g, x0 + W - 5, 99, 1.2, kick > 0.5 ? '#ff4040' : '#6a1414');
    for (const y0 of [105, 143]) {
      fillPts(g, [[x0 - 1, y0], [x0 + W + 1, y0], [x0 + W + 1, y0 + 37], [x0 - 1, y0 + 37]], '#101014');
      fillPts(g, [[x0 + 3, y0 + 3], [x0 + W - 3, y0 + 3], [x0 + W - 3, y0 + 34], [x0 + 3, y0 + 34]], '#2a2531');
      for (const [cx, cy] of [[12, 11], [34, 11], [12, 26], [34, 26]]) {
        const R = 8 * (1 + 0.1 * kick);
        disc(g, x0 + cx, y0 + cy, R, '#3c3846'); disc(g, x0 + cx, y0 + cy, R * 0.82, '#0d0c11');
        disc(g, x0 + cx, y0 + cy, R * 0.3, '#4a4656'); disc(g, x0 + cx - R * 0.1, y0 + cy - R * 0.12, R * 0.1, '#8a8698');
      }
    }
  }

  function etincelles(g, ox, oy, u, n, seed, vx0, spread, life) { // gerbe : traînées blanches, or puis orange
    for (let k = 0; k < n; k++) {
      const age = fract(u / life + hash(seed + k)) * life, vx = vx0 + (hash(seed + k * 3.1) - 0.5) * spread, vy = -95 - hash(seed + k * 7.7) * 70;
      const x = ox + vx * age, y = oy + vy * age + 160 * age * age, ux = vx, uy = vy + 320 * age, a = 1 - age / life;
      const c = age < life * 0.25 ? '#fffbe8' : age < life * 0.6 ? '#ffd34e' : '#ff8a2a';
      g.strokeStyle = rgba(c, a); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x - ux * 0.025, y - uy * 0.025); g.stroke();
    }
  }

  function fumee(g, u, y0, n, alpha, col) { // nappes de fumée qui dérivent, teintées par les projecteurs
    for (let k = 0; k < n; k++) {
      const x = ((k * 53 + u * (8 + 5 * hash(k)) * (k % 2 ? 1 : -1)) % 380 + 380) % 380 - 30, y = y0 + 10 * Math.sin(k * 1.7 + u * 0.8), r = 20 + 8 * Math.sin(u * 0.9 + k);
      disc(g, x, y, r, rgba(k % 3 ? '#b8a8e0' : col, alpha)); disc(g, x + r * 0.5, y - r * 0.3, r * 0.6, rgba('#e8e0ff', alpha * 0.7));
    }
  }

  function noteVolante(g, x, y, s, rot, c, double) { // croche (ou double croche liée) dessinée en vecteurs
    const ca = Math.cos(rot), sa = Math.sin(rot), T = (a, b) => [x + (a * ca - b * sa) * s, y + (a * sa + b * ca) * s];
    const tete = (cx) => [...Array(10).keys()].map((k) => { const a = k * Math.PI / 5, e = -0.4; const u = 1.25 * Math.cos(a), v = 0.85 * Math.sin(a); return T(cx + u * Math.cos(e) - v * Math.sin(e), u * Math.sin(e) + v * Math.cos(e)); });
    disc(g, ...T(double ? 1.8 : 0.4, -2.5), 4 * s, rgba(c, 0.18)); // halo
    fillPts(g, tete(0), c);
    trait(g, [T(1.1, -0.3), T(1.1, -5.2)], c, 0.7 * s);
    if (double) { fillPts(g, tete(3.8), c); trait(g, [T(4.9, -0.3), T(4.9, -5.6)], c, 0.7 * s); fillPts(g, [T(1.1, -5.2), T(4.9, -5.6), T(4.9, -4.3), T(1.1, -3.9)], c); }
    else { g.strokeStyle = c; g.lineWidth = 0.8 * s; g.beginPath(); const a = T(1.1, -5.2), q = T(3, -3.6), b = T(2.4, -1.6); g.moveTo(a[0], a[1]); g.quadraticCurveTo(q[0], q[1], b[0], b[1]); g.stroke(); }
  }

  // Le gros plan : u en s depuis le début du riff, bpm le tempo ; bulles : [{ who, texte, n }] dites par les danseurs.
  SX.rockeurRiff = (g, u, bpm, bulles = []) => {
    const R = SX.riffTemps(u, bpm), b = R.b, bar = Math.floor(b / 4), FIN = SX.RIFF_DAFT.final;
    const fin = b >= FIN ? ease((b - FIN) / 0.5) : 0; // accord final : bras levé, tête renversée
    const col = BEAMS[bar % 4];
    // fond : mur sombre, mur de LED en égaliseur
    const bg = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, SX.H) : null;
    if (bg) { bg.addColorStop(0, '#07051a'); bg.addColorStop(1, '#1f1238'); g.fillStyle = bg; } else g.fillStyle = '#120c28';
    g.fillRect(0, 0, SX.W, SX.H);
    for (let cI = 0; cI < 30; cI++) {
      const hgt = Math.floor(2 + 7 * R.kick * (0.4 + 0.6 * hash(cI + R.n * 31)) + 2 * Math.sin(cI * 0.5 + b * 1.5));
      for (let rI = 0; rI < hgt; rI++) { g.fillStyle = rgba(rI > 6 ? '#ff5ad1' : rI > 3 ? '#9b6bff' : '#7fd6ff', 0.22); g.fillRect(52 + cI * 7.2, 84 - rI * 7, 5.6, 5.6); }
    }
    // portique, projecteurs et faisceaux qui balaient sur 4 temps
    g.fillStyle = '#4a4a58'; g.fillRect(0, 6, SX.W, 1.5); g.fillRect(0, 13, SX.W, 1.5);
    g.strokeStyle = '#4a4a58'; g.lineWidth = 0.7; g.beginPath(); for (let x = 0; x <= SX.W; x += 8) { g.moveTo(x, 7); g.lineTo(x + 4, 13); g.lineTo(x + 8, 7); } g.stroke();
    [24, 78, 130, 190, 242, 296].forEach((cx, k) => {
      const c = BEAMS[(k + bar) % 4], a = (k % 2 ? 1 : -1) * (0.25 + 0.3 * Math.sin(b * Math.PI / 2 + k)), ex = cx + Math.tan(a) * 175;
      fillPts(g, [[cx - 2.5, 18], [cx + 2.5, 18], [ex + 26, SX.H], [ex - 26, SX.H]], rgba(c, 0.09 + 0.09 * R.kick));
      fillPts(g, [[cx - 4, 14], [cx + 4, 14], [cx + 4, 19], [cx - 4, 19]], '#1a1a20'); disc(g, cx, 19, 2.6, c); disc(g, cx, 19, 1.2, '#ffffff');
    });
    fumee(g, u, 150, 6, 0.1, col);
    baffle(g, 2, R.kick); baffle(g, SX.W - 48, R.kick);
    etincelles(g, 34, 178, u, 26, 11, 14, 50, 0.9); etincelles(g, SX.W - 34, 178, u, 26, 37, -14, 50, 0.9);
    DANSEURS.forEach((d) => danseur(g, d, b));

    // le chat rockeur : blouson, tête qui headbangue
    const pal = GENERIQUES[5], fur = '#3a3a3e', paw = '#f4f1ea', dy = 3 * R.bang * (1 - fin), x = 160 + 3 * Math.sin(Math.PI * b) * (1 - fin);
    fillPts(g, [[x - 66, SX.H], [x - 52, 116 + dy], [x - 30, 97 + dy], [x + 30, 97 + dy], [x + 52, 116 + dy], [x + 66, SX.H]], '#1b1b21'); // blouson
    fillPts(g, [[x - 50, 120 + dy], [x - 30, 100 + dy], [x - 24, 104 + dy], [x - 44, 126 + dy]], '#33333d'); // reflet du cuir
    fillPts(g, [[x - 13, 97 + dy], [x + 13, 97 + dy], [x + 4, 150], [x - 4, 150]], pal.m); // plastron blanc
    for (const s of [-1, 1]) { // revers cloutés
      fillPts(g, [[x + s * 13, 97 + dy], [x + s * 26, 99 + dy], [x + s * 18, 126 + dy], [x + s * 6, 150]], '#2b2b33');
      for (let k = 0; k < 4; k++) disc(g, x + s * (19 - k * 2.5), 104 + dy + k * 7, 0.9, '#e4e8ee');
      for (let k = 0; k < 5; k++) { const sx = x + s * (32 + k * 4.2), sy = 99 + dy + k * 4; fillPts(g, [[sx - 1.6, sy + 1.2], [sx + 1.6, sy + 1.2], [sx, sy - 1.8]], '#d8dce4'); disc(g, sx - 0.4, sy - 0.2, 0.4, '#ffffff'); } // épaulettes à pointes
    }
    trait(g, [[x + 8, 112 + dy], [x + 22, SX.H]], '#9aa0aa', 0.8); // fermeture éclair en biais
    fillPts(g, [[x - 9, 82 + dy], [x + 9, 82 + dy], [x + 11, 100 + dy], [x - 11, 100 + dy]], fur); // cou

    // tête (rotation calculée à la main) : coup de tête sur chaque temps, renversée sur l'accord final
    const hx = x + 2 * Math.sin(Math.PI * b) * (1 - fin), hy = 58 + 9 * R.bang * (1 - fin) - 4 * fin, r = 27;
    const h = { x: hx, y: hy, r, kind: 'chat', who: 5, a: 0.13 * Math.sin(Math.PI * b) * (1 - fin) - 0.12 * fin };
    head(g, h, 0, 'danse', 0);
    const ca = Math.cos(h.a), sa = Math.sin(h.a), TH = (a, c) => [hx + (a * ca - c * sa) * r, hy + (a * sa + c * ca) * r];
    const polyH = (pts, c) => fillPts(g, pts.map((p) => TH(p[0], p[1])), c);
    const lag = bangAt(b) - bangAt(b - 0.12); // la crête suit le mouvement avec retard
    for (let k = 0; k < 7; k++) {
      const a0 = -0.42 + k * 0.14, hgt = 1.22 + 0.12 * Math.sin(k * 1.9) + 0.18 * (1 - Math.abs(k - 3) / 3), bend = -0.3 * lag + 0.12 * Math.cos(Math.PI * b) * (1 - fin);
      polyH([[a0 - 0.1, -0.74], [a0 + 0.1, -0.76], [a0 + 0.04 + bend * 0.5, -hgt + 0.35 * Math.max(0, -lag)]], '#b81c28');
      polyH([[a0 - 0.06, -0.76], [a0 + 0.06, -0.77], [a0 + 0.02 + bend * 0.5, -hgt + 0.08 + 0.35 * Math.max(0, -lag)]], '#ff4a4a');
    }
    for (const s of [-1, 1]) polyH([[s * 0.1, -0.36], [s * 0.72, -0.38], [s * 0.7, 0.06], [s * 0.5, 0.2], [s * 0.2, 0.18], [s * 0.1, 0.04]], '#0a0a0e'); // lunettes noires
    polyH([[-0.12, -0.3], [0.12, -0.3], [0.12, -0.24], [-0.12, -0.24]], '#0a0a0e');
    for (const s of [-1, 1]) { // reflets des projecteurs dans les verres
      polyH([[s * 0.22, -0.32], [s * 0.34, -0.32], [s * 0.24, 0.12], [s * 0.16, 0.12]], rgba(col, 0.55));
      polyH([[s * 0.42, -0.32], [s * 0.47, -0.32], [s * 0.37, 0.1], [s * 0.33, 0.1]], 'rgba(255,255,255,0.35)');
    }
    if (R.kick > 0.6) { const q = TH(-0.5, -0.28), L = 3 + 3 * R.kick; trait(g, [[q[0] - L, q[1]], [q[0] + L, q[1]]], '#ffffff', 0.7); trait(g, [[q[0], q[1] - L], [q[0], q[1] + L]], '#ffffff', 0.7); } // éclat sur le temps
    const open = 0.1 + 0.12 * R.bang * (1 - fin) + 0.22 * fin; // gueule ouverte sur le temps, grande sur l'accord final
    polyH([[-0.24, 0.42], [0.24, 0.42], [0.18, 0.46 + open], [0, 0.5 + open * 1.2], [-0.18, 0.46 + open]], '#5a1424');
    polyH([[-0.1, 0.44 + open], [0.1, 0.44 + open], [0, 0.5 + open * 1.1]], '#e47c8a'); // langue
    for (const s of [-1, 1]) polyH([[s * 0.2, 0.42], [s * 0.12, 0.42], [s * 0.16, 0.42 + 0.1 + open * 0.3]], '#ffffff'); // crocs
    { const e = TH(0.9, -0.3); g.strokeStyle = '#ffd34e'; g.lineWidth = 0.9; g.beginPath(); g.arc(e[0], e[1] + 3, 2.2, 0, Math.PI * 2); g.stroke(); }

    // guitare électrique, repère (s le long du manche, w en travers) ; elle suit le corps
    const O = [118, 150 + dy], th = -0.42, ct = Math.cos(th), st = Math.sin(th);
    const G = (s, w) => [O[0] + ct * s - st * w, O[1] + st * s + ct * w], GP = (pts) => pts.map((p) => G(p[0], p[1]));
    const CORPS = [[28, -14], [22, -18], [14, -17], [8, -15], [2, -17], [-8, -21], [-18, -22], [-27, -19], [-33, -12], [-35, -4], [-35, 4], [-33, 12], [-27, 19], [-18, 22], [-8, 21], [2, 17], [8, 15], [14, 17], [22, 18], [28, 14], [24, 10], [18, 9], [16, 4], [16, -4], [18, -9], [24, -10]];
    fillPts(g, GP(CORPS), '#6e0d18');
    fillPts(g, GP(CORPS.map(([s, w]) => [-3 + (s + 3) * 0.9, w * 0.86])), '#c41e2c');
    fillPts(g, GP(CORPS.map(([s, w]) => [-6 + (s + 6) * 0.62, -4 + (w + 4) * 0.55])), '#e2404a'); // flamme claire au centre
    g.strokeStyle = '#f2e6cc'; g.lineWidth = 0.5; g.beginPath(); GP(CORPS).forEach((p, n) => (n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke(); // filet
    fillPts(g, GP([[15, -8], [10, -11], [-2, -12], [-12, -11], [-17, -6], [-16, 8], [-8, 12], [6, 11], [14, 7]]), '#ece6da'); // plaque nacrée
    for (const [sP, ws] of [[8, 6.8], [-6, 6.8]]) { // micros, plots
      fillPts(g, GP([[sP - 3, -ws], [sP + 3, -ws], [sP + 3, ws], [sP - 3, ws]]), '#121216');
      for (let i = 0; i < 6; i++) disc(g, ...G(sP, -4.5 + i * 1.8), 0.45, '#b8bcc6');
    }
    fillPts(g, GP([[-17, -7.5], [-13, -7.5], [-13, 7.5], [-17, 7.5]]), '#c8ccd4'); // chevalet
    for (let i = 0; i < 6; i++) disc(g, ...G(-14.6, -4.5 + i * 1.8), 0.5, '#f2f4f8');
    for (const [sK, wK] of [[-22, 11], [-15, 14], [-27, 5], [-21, 17]]) { disc(g, ...G(sK, wK), 1.7, '#d4b04a'); disc(g, ...G(sK, wK), 0.6, '#5a4a1a'); } // boutons
    { const a = G(21, -13), q = G(24, -15.5); trait(g, [a, q], '#e4e4ea', 0.7); disc(g, q[0], q[1], 0.7, '#f4f4f8'); } // sélecteur
    // manche, frettes, repères, tête
    const NUT = 118, sF = (k) => NUT - 170 * (1 - Math.pow(2, -k / 12));
    fillPts(g, GP([[16, -4.4], [NUT, -3.6], [NUT, 3.6], [16, 4.4]]), '#d9b27a');
    fillPts(g, GP([[16, -3.8], [NUT, -3.1], [NUT, 3.1], [16, 3.8]]), '#3a2418');
    for (let k = 1; k <= 15; k++) { const s = sF(k), w = 3.1 + (NUT - s) * 0.007; trait(g, [G(s, -w), G(s, w)], '#c0c4cc', 0.5); }
    for (const k of [3, 5, 7, 9, 15]) disc(g, ...G((sF(k) + sF(k - 1)) / 2, 0), 0.8, '#ece6da');
    for (const w of [-1.6, 1.6]) disc(g, ...G((sF(12) + sF(11)) / 2, w), 0.8, '#ece6da');
    fillPts(g, GP([[NUT, -3.6], [124, -5.4], [139, -6.2], [141, -2], [138, 4.8], [124, 4.6], [NUT, 3.6]]), '#141418'); // tête du manche
    trait(g, [G(NUT, -3.4), G(NUT, 3.4)], '#f2ead6', 0.9); // sillet
    for (const sM of [124.5, 129.5, 134.5]) for (const s of [-1, 1]) { const a = G(sM, s * 5.2), q = G(sM, s * 8.2); trait(g, [a, q], '#c8ccd4', 0.9); disc(g, q[0], q[1], 1.3, '#e8eaf0'); }
    // cordes qui vibrent : enveloppe floue et corde à l'instant
    const cur = SX.riffNote(u, bpm), e = cur.e, dt = e ? u - e.t : 9;
    const amp = !e ? 0 : e.mute ? 0.9 * Math.exp(-dt * 30) : 2.4 * Math.exp(-dt * (e.dur > 0.5 ? 2.2 : 8));
    for (let i = 0; i < 6; i++) {
      const A = G(-14.6, -4.5 + i * 1.8), B = G(NUT, -2.6 + i * 1.04), M = lerp(A, B, 0.5), nx = -st, ny = ct, ai = amp * (i <= 2 ? 1 : 0.4);
      if (ai > 0.25) { g.fillStyle = 'rgba(255,248,220,0.25)'; g.beginPath(); g.moveTo(A[0], A[1]); g.quadraticCurveTo(M[0] + nx * 2 * ai, M[1] + ny * 2 * ai, B[0], B[1]); g.quadraticCurveTo(M[0] - nx * 2 * ai, M[1] - ny * 2 * ai, A[0], A[1]); g.fill(); }
      const d = ai * Math.sin(u * 157 + i * 1.7);
      g.strokeStyle = i <= 2 ? '#c9b48c' : '#e4e6ec'; g.lineWidth = 0.7 - i * 0.07; g.beginPath(); g.moveTo(A[0], A[1]); g.quadraticCurveTo(M[0] + nx * 2 * d, M[1] + ny * 2 * d, B[0], B[1]); g.stroke();
    }

    // main gauche sur le manche : se déplace de case en case, doigts en accord de puissance
    const d1 = e ? doigte(e.f) : { fret: 5, corde: 0 }, d0 = cur.prev ? doigte(cur.prev.f) : d1, mv = ease(dt / 0.06);
    const sH = ((sF(d0.fret) + sF(d0.fret - 1)) / 2) * (1 - mv) + ((sF(d1.fret) + sF(d1.fret - 1)) / 2) * mv;
    const wC = (c, s) => (-4.5 + c * 1.8) + ((-2.6 + c * 1.04) - (-4.5 + c * 1.8)) * (s + 14.6) / (NUT + 14.6); // corde c à l'abscisse s
    const shR = [x + 28, 102 + dy], palm = G(sH + 3, 8.5), elbowR = [x + 56, 134 + dy];
    membre(g, shR, elbowR, 6.5, 5.5, '#1b1b21'); membre(g, elbowR, lerp(elbowR, palm, 0.78), 5.5, 4.6, '#1b1b21');
    disc(g, ...lerp(elbowR, palm, 0.78), 4.8, '#2b2b33'); // poignet clouté
    for (let k = 0; k < 3; k++) disc(g, ...lerp(lerp(elbowR, palm, 0.78), elbowR, 0.04 + k * 0.05), 0.7, '#e4e8ee');
    fillPts(g, [...Array(12).keys()].map((k) => { const a = k * Math.PI / 6; return G(sH + 3 + 4.6 * Math.cos(a), 8.5 + 3.6 * Math.sin(a)); }), paw);
    { const tb = G(sH + 5, -5.2); membre(g, G(sH + 5, -2), tb, 1.1, 1, paw); } // pouce au-dessus du manche
    const pressed = e && !e.mute ? 0 : 0.8; // relâché pendant les notes étouffées
    const caseS = (k) => (sF(k) + sF(k - 1)) / 2, FING = [[0, 0, 0], [1, 1, 1], [2, 1, 2], [3, 2, 2]]; // doigt, corde, case (relatives)
    FING.forEach(([j, dc, df]) => {
      const lift = j === 1 ? 2.0 + 1.2 * Math.sin(u * 23) : 0, c = Math.min(5, d1.corde + dc);
      const sp = caseS(d0.fret + df) * (1 - mv) + caseS(d1.fret + df) * mv, tip = G(sp, wC(c, sp) - lift - pressed), base = G(sH + 6 - j * 3.2, 6);
      const mid = G((sp + sH + 6 - j * 3.2) / 2, 3.4 - lift * 0.5);
      membre(g, base, mid, 1.25, 1.15, paw); membre(g, mid, tip, 1.15, 1, paw); disc(g, tip[0], tip[1], 1, '#e8a0a8');
    });

    // main droite : médiator en va-et-vient sur les doubles croches, puis moulinet sur l'accord final
    const wS = 8 * Math.sin(Math.PI * 4 * b), hit = G(3, wS), shL = [x - 28, 102 + dy], up = [x - 64, 30];
    const pawR = fin > 0 ? (() => { const m = [hit[0] - 30, hit[1] - 50]; const k = fin, a = lerp(hit, m, k), c = lerp(m, up, k); return lerp(a, c, k); })() : hit;
    const elbowL = [x - 56 - 6 * fin, 122 + dy - 30 * fin];
    membre(g, shL, elbowL, 6.5, 5.6, '#1b1b21'); membre(g, elbowL, lerp(elbowL, pawR, 0.8), 5.6, 4.8, '#1b1b21');
    disc(g, ...lerp(elbowL, pawR, 0.8), 5, '#2b2b33');
    for (let k = 0; k < 3; k++) disc(g, ...lerp(lerp(elbowL, pawR, 0.8), elbowL, 0.04 + k * 0.05), 0.7, '#e4e8ee');
    disc(g, pawR[0], pawR[1], 5, paw); disc(g, pawR[0] + 1.5, pawR[1] + 1.8, 1.6, '#e8a0a8'); // coussinets
    for (const k of [-1, 0, 1]) disc(g, pawR[0] - 3.4 + k * 2.4, pawR[1] - 3.6 + Math.abs(k) * 0.6, 1.3, paw);
    fillPts(g, [[pawR[0] + 2, pawR[1] - 1], [pawR[0] + 7, pawR[1] + 1], [pawR[0] + 3, pawR[1] + 4]], '#ffd34e'); // médiator

    // notes qui jaillissent de la guitare à chaque note ouverte
    riffNotes(bpm).forEach((ev, i) => {
      const age = u - ev.t;
      if (ev.mute || age < 0 || age > 1.3) return;
      const s0 = G(6, -18), vx = -30 + 70 * hash(i + 3), vy = -60 - 30 * hash(i + 9);
      const nx = s0[0] + vx * age + 6 * Math.sin(age * 7 + i), ny = s0[1] + vy * age + 10 * age * age;
      g.save(); g.globalAlpha = 1 - Math.max(0, (age - 0.9) / 0.4);
      noteVolante(g, nx, ny, Math.min(1, age / 0.12) * (1.4 + 0.6 * hash(i + 5)), 0.4 * Math.sin(age * 5 + i), BEAMS[i % 4], hash(i + 1) > 0.55);
      g.restore();
    });
    if (fin > 0) etincelles(g, ...G(0, -10), u - FIN * 60 / bpm, 40, 91, 0, 160, 0.7); // gerbe de l'accord final
    fumee(g, u + 7, 178, 5, 0.07, col);
    for (const bu of bulles) { const d = DANSEURS.find((q) => q.who === bu.who); if (d) SX.bulle(g, bu.texte, Math.min(d.x, 262), 70, d.x, d.y - d.r - 6, bu.n); }
    // stroboscope sur chaque temps (à la croche sur l'avant-dernière mesure), éclair blanc à la coupe
    const strobe = b >= 8 && b < FIN ? Math.exp(-fract(b * 2) * 9) : R.kick ** 1.5;
    g.fillStyle = `rgba(255,255,255,${(0.2 * strobe + (u < 0.1 ? 0.6 * (1 - u / 0.1) : 0)).toFixed(3)})`; g.fillRect(0, 0, SX.W, SX.H);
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
    // la feuille de résultats tombe à 3 s, tampon aussitôt ; une ligne par école (o.lignes : [[école, mention, couleur]]).
    // Feuille en transparence pour laisser voir Sixtine ; lettres opaques, détourées de clair pour rester lisibles.
    if (t >= 3) {
      const L = o.lignes || [[o.ecole, o.admise, o.stamp]], H = 20 + 16 * L.length;
      const k = ease((t - 3) / 0.25), y = -(H + 6) + k * (H + 20), px = SX.W / 2 - 62;
      g.fillStyle = 'rgba(247,243,234,0.38)'; g.fillRect(px, y, 124, H);
      g.strokeStyle = 'rgba(247,243,234,0.8)'; g.lineWidth = 0.6; g.strokeRect(px, y, 124, H);
      const net = { shadow: 'rgba(255,255,255,0.85)' };
      SX.text(g, o.concours, px + 6, y + 5, { color: '#4a4358', ...net });
      L.forEach(([ecole, admise, stamp], i) => {
        const ly = y + 17 + 16 * i;
        SX.text(g, ecole, px + 6, ly, { scale: 1.4, color: '#2a2430', ...net });
        if (t >= 3.05 + 0.25 * i) {
          const s = t < 3.2 + 0.25 * i ? 2 : 1, c = stamp || '#d23a3a';
          const sw = SX.textWidth(admise) + 8, sx = px + 120 - sw;
          g.strokeStyle = c; g.lineWidth = 1; g.strokeRect(sx - s, ly - 2 - s, sw + 2 * s, 14 + 2 * s);
          SX.text(g, admise, sx + sw / 2, ly + 2, { align: 'center', color: c, ...net });
          if (!api.still && !api.fired.has(o.id + ':stamp' + i)) { api.fired.add(o.id + ':stamp' + i); api.audio.sfx('stamp'); }
        }
      });
    }
    if (o.extra) o.extra(g, t, CAM);
    TETES.forEach((h, i) => head(g, h, i, o.humeur(i), t));
    if (o.bulles !== false) for (const b of SX.resultatBulles(o.id, t)) { // un animal parle (o.bulles === false : le plan les dessine lui-même) : bulle au-dessus de sa tête, côté Sixtine
      const h = TETES[b.tete], bx = h.x + Math.sign(SX.W / 2 - h.x) * 40, by = Math.min(h.y - 30, SX.H - 40);
      SX.bulle(g, b.texte(), bx, by, h.x + Math.sign(SX.W / 2 - h.x) * 4, h.y - h.r - 2, Math.floor((t - b.de) * 30));
    }
    if (o.after) o.after(g, t);
  };
})(globalThis.SX);
