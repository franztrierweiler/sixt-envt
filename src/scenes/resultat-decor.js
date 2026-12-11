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
  SX.RESULTAT_PETIT_CHAT = 23; // le petit chat du bas, à droite, qui répond à la vache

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
      oval(0, 0, 1, 0.88, p.c); // tête
      if (p.rayures) for (const u of [-0.25, 0, 0.25]) poly([[u - 0.07, -0.86], [u + 0.07, -0.86], [u, -0.5]], p.k);
      if (h.who === 'bridget') oval(0, 0.25, 0.62, 0.55, '#9a96a0', 12); // masque gris du lynx point
      oval(0, 0.42, 0.5, 0.36, p.m, 12); // museau
      // yeux selon l'humeur
      for (const s of [-1, 1]) {
        const ex = s * 0.38, ey = -0.08;
        if (happy) line([[ex - 0.2, ey + 0.06], [ex, ey - 0.12], [ex + 0.2, ey + 0.06]], '#1a1418', 1.1); // yeux plissés de joie
        else if (mood === 'pleure') { line([[ex - 0.2, ey - 0.04], [ex, ey + 0.08], [ex + 0.2, ey - 0.04]], '#1a1418', 1); }
        else if (mood === 'decu') { oval(ex, ey + 0.04, 0.17, 0.12, p.e, 8); poly([[ex - 0.22, ey - 0.12], [ex + 0.22, ey - 0.12], [ex + 0.22, ey + 0.02], [ex - 0.22, ey + 0.02]], p.c); line([[ex - s * 0.2, ey - 0.22], [ex + s * 0.18, ey - 0.12]], '#1a1418', 0.7); }
        else { oval(ex, ey, 0.2, 0.22, p.e, 10); oval(ex, ey + 0.02, 0.08, 0.18, '#141014', 8); oval(ex - 0.06, ey - 0.08, 0.05, 0.05, '#ffffff', 6); } // grands yeux qui attendent
      }
      poly([[-0.1, 0.24], [0.1, 0.24], [0, 0.34]], '#e47c8a'); // nez
      if (happy) oval(0, 0.5, 0.16, 0.14, '#7a2a3a', 10);
      else if (sad) line([[-0.18, 0.56], [0, 0.46], [0.18, 0.56]], '#3a2a2a', 0.7);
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
      if (h.who === 'colley') poly([[-0.12, -0.95], [0.12, -0.95], [0.2, 0.3], [-0.2, 0.3]], '#f4f1ea'); // liseré blanc
      oval(0, 0.45, 0.5, 0.4, p.m, 12); // museau
      for (const s of [-1, 1]) {
        if (happy) line([[s * 0.35 - 0.18, -0.12], [s * 0.35, -0.28], [s * 0.35 + 0.18, -0.12]], '#1a1418', 1.1);
        else { oval(s * 0.35, -0.18, 0.15, sad ? 0.09 : 0.16, '#f4efe6', 8); oval(s * 0.35, -0.16, 0.09, sad ? 0.06 : 0.1, p.e, 8); }
      }
      oval(0, 0.3, 0.2, 0.14, '#141014', 8); // truffe
      if (!sad) oval(0, 0.78, 0.15, happy ? 0.28 : 0.18, '#e47c8a', 8); // langue (halète)
      poly([[-0.6, 0.78], [0.6, 0.78], [0.55, 0.9], [-0.55, 0.9]], p.collier);
    }
  }

  // Bulle de dialogue : texte centré en (x, y), pointe vers (tx, ty).
  SX.bulle = (g, s, x, y, tx, ty, n = Infinity) => {
    const w = SX.textWidth(s) + 10, x0 = Math.max(2, Math.min(SX.W - w - 2, x - w / 2));
    g.fillStyle = '#ffffff'; g.fillRect(x0, y - 7, w, 15);
    g.beginPath(); g.moveTo(Math.max(x0 + 4, Math.min(x0 + w - 10, tx - 4)), y + 8); g.lineTo(Math.max(x0 + 10, Math.min(x0 + w - 4, tx + 4)), y + 8); g.lineTo(tx, ty); g.closePath(); g.fill();
    SX.text(g, s.slice(0, n), x0 + 5, y - 3, { color: '#1a1423' });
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
    if (o.after) o.after(g, t);
  };
})(globalThis.SX);
