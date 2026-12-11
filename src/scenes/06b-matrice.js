// Plan 6 bis — La matrice (10 s) : la musique commence. D'abord deux gros plans 2D d'une seconde : Bridget, puis
// Bébé-chat, qu'on reconnaît derrière la visière de leur casque ; chacune fait un clin d'œil en souriant discrètement.
// Ensuite Sur fond noir, en contre-plongée, deux chats DJ casqués, bras
// croisés, immobiles ; à 1,5 s ils se mettent à jouer : le fond devient disco (boule à facettes, rayons, sol
// lumineux, lasers) et ils hochent la tête en rythme, LED qui défilent.
// En haut : « Faisons entrer Sixtine dans la matrice de la 5/2 ».
(function (SX) {
  const P = SX.P3, M = SX.M;
  const BPM = 118, COLORS = ['255,90,209', '127,214,255', '255,211,78', '62,207,90'];
  const MIXER = M.mixer();
  const PRE = 2, START = PRE + 1.5, ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  // Les chats restent immobiles, bras croisés, puis se mettent à jouer à 1,5 s : le fond devient disco.
  SX.matriceDisco = (t) => ease((t - START) / 0.6);
  // Hochement de tête (rad) : un coup vers l'avant à chaque temps de la musique, une fois qu'ils jouent.
  SX.matriceHochement = (t) => { if (t < START) return 0; const ph = ((t - PRE) * BPM / 60) % 1; return 0.2 * Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 2); };
  // Boule à facettes (2D) : facettes en grille qui défilent avec la rotation, reflets, rayons et taches de lumière.
  function disco(g, t, k, pulse) {
    const bg = g.createRadialGradient ? g.createRadialGradient(SX.W / 2, 70, 10, SX.W / 2, 70, 220) : null;
    if (bg) { bg.addColorStop(0, `rgba(150,40,170,${0.55 * k})`); bg.addColorStop(0.5, `rgba(70,20,110,${0.5 * k})`); bg.addColorStop(1, `rgba(10,0,30,${0.4 * k})`); g.fillStyle = bg; }
    else g.fillStyle = `rgba(90,25,120,${0.5 * k})`;
    g.fillRect(0, 0, SX.W, SX.H);
    const bx = 266, by = 36, r = 14, rot = t * 1.2;
    for (let i = 0; i < 9; i++) { // rayons
      const a = rot * 0.6 + i * 0.7;
      g.fillStyle = `rgba(${COLORS[i % 4]},${0.1 * k})`; g.beginPath(); g.moveTo(bx, by);
      g.lineTo(bx + Math.cos(a) * 340, by + Math.sin(a) * 340); g.lineTo(bx + Math.cos(a + 0.06) * 340, by + Math.sin(a + 0.06) * 340); g.closePath(); g.fill();
    }
    for (let i = 0; i < 60; i++) { // taches de lumière qui tournent sur les murs
      const a = SX.hash(i * 3.1) * Math.PI * 2 + rot * 0.5, d = 40 + SX.hash(i * 1.7) * 260;
      const x = bx + Math.cos(a) * d * 1.2, y = by + Math.sin(a) * d * 0.6 + 40;
      if (x < 0 || x > SX.W || y < 0 || y > SX.H) continue;
      g.fillStyle = `rgba(${COLORS[i % 4]},${(0.35 + 0.4 * pulse) * k})`; g.fillRect(x, y, 1.6, 1.2);
    }
    g.fillStyle = `rgba(200,200,210,${k})`; g.fillRect(bx - 0.4, 0, 0.8, by - r); // fil
    for (let row = -4; row <= 4; row++) for (let col = -5; col <= 5; col++) { // facettes
      const lat = row / 4.5 * Math.PI / 2, lon = col / 5.5 * Math.PI / 2 + ((rot % 0.6) / 0.6) * (Math.PI / 11);
      if (Math.abs(lon) > Math.PI / 2) continue;
      const x = bx + Math.sin(lon) * Math.cos(lat) * r, y = by + Math.sin(lat) * r, w = 2.6 * Math.cos(lon) * Math.cos(lat) + 0.4;
      const shine = SX.hash(row * 7 + col * 13 + Math.floor(t * 6)) > 0.85;
      g.fillStyle = shine ? '#ffffff' : (row + col) % 2 ? '#cfd6e0' : '#8e98a8';
      g.globalAlpha = k; g.fillRect(x - w / 2, y - 1.3, w, 2.4); g.globalAlpha = 1;
    }
  }

  // Liserés et reflets fins tracés en 2D sur le casque 3D (au-dessus des facettes) : bords de visière, joint,
  // reflet net en haut de la coque, reflet oblique sur la visière.
  const S = 1.7, Z = -0.45, D = Math.PI / 180;
  function liseres(g, cat, x, cam, gold, on) {
    const pt = (u, ph, k = 1.004) => { const p = cat.casque(u * D, ph * D, k); return P.project([p[0] * S + x, p[1] * S, p[2] * S + Z], cam); };
    const line = (pts, c, w) => { const q = pts.filter(Boolean); if (q.length < 2) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
    const arc = (f, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => f(a0 + (a1 - a0) * i / n));
    const edge = gold ? '#f6e3a0' : '#ffffff', a = (v) => `rgba(255,255,255,${v * on})`;
    if (gold) { // contour de la visière (ellipse sur la coque)
      line(arc((s) => pt(60 * Math.sin(s), 95 - 30 * Math.cos(s)), -Math.PI, Math.PI, 32), `rgba(70,50,10,${0.9 * on})`, 0.5);
      line(arc((s) => pt(64 * Math.sin(s), 95 - 33 * Math.cos(s)), -1.3, 1.3, 16), edge, 0.3);
    } else { // bords du bandeau et joint de la coque
      line(arc((u) => pt(u, 77.5), -110, 110), edge, 0.35); line(arc((u) => pt(u, 104.5), -110, 110), `rgba(60,64,72,${on})`, 0.35);
      line(arc((u) => pt(u, 117.5), -100, 100), `rgba(90,96,106,${on})`, 0.3);
    }
    line(arc((u) => pt(u, 30), -70, -15, 10), a(0.75), 0.6); // reflet net en haut de la coque
    line(arc((u) => pt(u, 42), -80, -50, 6), a(0.4), 0.4);
    line(arc((s) => pt(-40 + s * 18, 84 + s * 14, 1.01), 0, 1, 4), a(gold ? 0.35 : 0.25), 0.7); // reflet oblique sur la visière
    line(arc((s) => pt(-28 + s * 10, 86 + s * 8, 1.01), 0, 1, 3), a(0.18), 0.5);
  }

  // Gros plans : [qui, casque, couleur du projecteur] ; le clin d'œil (0 → 1 → 0) au milieu de la seconde.
  const GROS_PLANS = [['bridget', 'argent', '127,214,255'], ['bebe', 'or', '255,90,209']];
  SX.matriceGrosPlan = (t) => {
    if (t >= PRE) return null;
    const i = Math.floor(t), u = t - i, [who, casque, spot] = GROS_PLANS[i];
    return { who, casque, spot, u, clin: Math.max(0, Math.min(1, 1 - Math.abs(u - 0.55) / 0.18 + 0.4)) * (u > 0.3 && u < 0.8 ? 1 : 0) };
  };
  // Afficheur à points (5 × 7) : lettrage électro en matrice de LED, dessiné ici (aucune police ni lettrage existant).
  const GLYPHES = {
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'], a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
    f: ['00110', '01001', '01000', '11100', '01000', '01000', '01000'], t: ['01000', '01000', '11100', '01000', '01000', '01001', '00110'],
    c: ['00000', '00000', '01110', '10000', '10000', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  };
  SX.matriceGlyphes = GLYPHES;
  // Texte s en points de pas p à partir de (x, y) ; n lettres allumées (les suivantes et les points éteints restent visibles,
  // très atténués) ; rgb : couleur des points allumés, entourés d'une lueur.
  function matrice(g, s, x, y, p, n, rgb) {
    [...s].forEach((ch, i) => {
      const G = GLYPHES[ch] || GLYPHES[' '], on = i < n;
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
        const px = x + (i * 6 + c) * p, py = y + r * p, lit = on && G[r][c] === '1';
        if (!lit) { g.fillStyle = `rgba(${rgb},0.07)`; g.fillRect(px, py, p * 0.7, p * 0.7); continue; }
        g.fillStyle = `rgba(${rgb},0.22)`; g.fillRect(px - p * 0.35, py - p * 0.35, p * 1.4, p * 1.4); // lueur
        g.fillStyle = `rgb(${rgb})`; g.fillRect(px, py, p * 0.7, p * 0.7);
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(px + p * 0.15, py + p * 0.15, p * 0.3, p * 0.3);
      }
    });
  }
  SX.matriceAfficheur = matrice;

  // Gros plan 2D : le masque remplit l'écran (coque métallique en dégradé, reflets nets, grande visière noire galbée,
  // joints, oreilles de chat, LED) ; la tête de la chatte n'est qu'une apparition derrière la visière (alpha faible).
  function grosPlan(g, t) {
    const G = SX.matriceGrosPlan(t), i = G.who === 'bridget' ? 0 : 1, gold = G.casque === 'or';
    const r = 64 * (1 + G.u * 0.06), mx = (i ? 214 : 106) + (i ? -1 : 1) * G.u * 4, my = 100;
    const bg = g.createRadialGradient ? g.createRadialGradient(mx, my - 20, 10, mx, my, 230) : null;
    if (bg) { bg.addColorStop(0, `rgba(${G.spot},0.5)`); bg.addColorStop(0.6, 'rgba(20,8,40,1)'); bg.addColorStop(1, '#05030c'); g.fillStyle = bg; } else g.fillStyle = `rgba(${G.spot},0.3)`;
    g.fillRect(0, 0, SX.W, SX.H);
    const SHINE = gold ? '#d9b44a' : '#c9ced6', RIM = gold ? '#8a6a1c' : '#7d848e', DARK = gold ? '#5e4510' : '#5a616b';
    const Q = ([u, v]) => [mx + u * r, my + v * r];
    const path = (pts, close = true) => { pts.forEach((p, k) => { const q = Q(p); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); if (close) g.closePath(); };
    const fill = (pts, c) => { g.fillStyle = c; g.beginPath(); path(pts); g.fill(); };
    const stroke = (pts, c, w, close = false) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); path(pts, close); g.stroke(); };
    const ov = (cu, cv, ru, rv, a0 = 0, a1 = 2 * Math.PI, n = 64) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [cu + ru * Math.cos(a), cv + rv * Math.sin(a)]; });
    const area = (pts) => pts.reduce((s, p, k) => { const q = pts[(k + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const grad = (u0, v0, u1, v1, stops) => { if (!g.createLinearGradient) return stops[0][1]; const [x0, y0] = Q([u0, v0]), [x1, y1] = Q([u1, v1]), L = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([k, c]) => L.addColorStop(k, c)); return L; };
    const METAL = gold ? [[0, '#fff3c4'], [0.28, '#efcd68'], [0.55, '#9c7a24'], [0.68, '#f6dc86'], [0.85, '#b38d2e'], [1, '#4e390c']]
      : [[0, '#ffffff'], [0.28, '#e4e8ee'], [0.55, '#8d949e'], [0.68, '#f1f3f6'], [0.85, '#a9b0ba'], [1, '#474d56']];
    // visière : bandeau large qui épouse la coque (argent), ou grand écran en écu arrondi (or)
    const VIS = gold
      ? Array.from({ length: 64 }, (_, k) => { const s = k / 64 * 2 * Math.PI, sn = Math.sin(s), cs = Math.cos(s), v = -0.5 * Math.sign(cs) * Math.abs(cs) ** 0.7; return [0.8 * Math.sign(sn) * Math.abs(sn) ** 0.7 * (1 - 0.2 * Math.max(0, v / 0.5)), v + 0.02]; })
      : [...Array.from({ length: 25 }, (_, k) => { const u = -0.93 + 1.86 * k / 24; return [u, -0.42 + 0.2 * u * u]; }), ...Array.from({ length: 25 }, (_, k) => { const u = 0.93 - 1.86 * k / 24; return [u, 0.36 - 0.1 * u * u]; })];
    const SHELL = ov(0, 0.02, 1, 1.1);
    // col du blouson, puis oreilles (la coque recouvre leur base)
    fill([[-1.3, 1.9], [-0.95, 1.0], [-0.35, 0.95], [0, 1.25], [0.35, 0.95], [0.95, 1.0], [1.3, 1.9]], '#141418');
    fill([[-0.35, 0.95], [0, 1.25], [-0.12, 1.9], [-0.55, 1.9]], '#2a2a30'); fill([[0.35, 0.95], [0, 1.25], [0.12, 1.9], [0.55, 1.9]], '#2a2a30');
    fill(ov(0, 0.98, 0.5, 0.14), RIM);
    for (const s of [-1, 1]) {
      const ear = [[s * 0.38, -0.88], [s * 0.62, -1.38], [s * 0.7, -1.47], [s * 0.78, -1.38], [s * 0.95, -0.55]];
      fill(ear, grad(s * 0.4, -1.4, s * 0.9, -0.6, METAL)); stroke(ear.slice(0, 3), 'rgba(255,255,255,0.7)', 0.6);
      fill([[s * 0.5, -0.86], [s * 0.66, -1.24], [s * 0.7, -1.3], [s * 0.75, -1.22], [s * 0.85, -0.7]], '#e89aa8');
      fill([[s * 0.58, -0.9], [s * 0.68, -1.12], [s * 0.76, -0.85]], 'rgba(255,214,222,0.6)');
    }
    // visière (fond), puis l'apparition de la chatte, discrète, derrière le verre fumé
    fill(VIS, '#030306');
    const glow = g.createRadialGradient ? g.createRadialGradient(mx, my, 2, mx, my, r * 0.8) : null;
    if (glow) { glow.addColorStop(0, `rgba(${G.spot},0.22)`); glow.addColorStop(1, 'rgba(0,0,0,0)'); fill(VIS, glow); }
    const hv = gold ? 0.06 : 0.0;
    g.globalAlpha = 0.24; SX.teteAnimal(g, { kind: 'chat', who: G.who, x: mx, y: my + hv * r, r: r * (gold ? 0.44 : 0.42), a: 0, clin: G.clin }, 'clin', t); g.globalAlpha = 1;
    fill(VIS, gold ? 'rgba(25,14,0,0.3)' : 'rgba(4,10,24,0.3)');
    // coque percée de la visière (sens de parcours opposés : le trou reste vide), à-plat puis dégradé métallique
    const hole = area(VIS) * area(SHELL) > 0 ? VIS.slice().reverse() : VIS;
    for (const c of [SHINE, grad(-0.7, -1.0, 0.6, 1.1, METAL)]) { g.fillStyle = c; g.beginPath(); path(SHELL); path(hole); g.fill(); }
    // joints : bord de visière, liseré clair, couture de la coque
    stroke(VIS, RIM, 2.2, true); stroke(VIS, gold ? 'rgba(255,240,190,0.8)' : 'rgba(255,255,255,0.85)', 0.5, true);
    if (gold) { stroke(ov(0, 0.02, 0.97, 1.07, 0.15 * Math.PI, 0.85 * Math.PI, 24), DARK, 0.7); }
    else { stroke(ov(0, 0.25, 0.99, 0.62, 0.05 * Math.PI, 0.95 * Math.PI, 24), DARK, 0.7); for (const s of [-1, 1]) stroke(ov(s * 0.9, 0.0, 0.07, 0.22, 0, 2 * Math.PI, 16), DARK, 0.6); }
    // reflets nets : croissant clair en haut à gauche, point spéculaire, liseré coloré du projecteur à droite
    stroke(ov(0, 0.02, 0.9, 1.0, 1.08 * Math.PI, 1.42 * Math.PI, 20), 'rgba(255,255,255,0.75)', 2.2);
    stroke(ov(0, 0.02, 0.8, 0.9, 1.15 * Math.PI, 1.35 * Math.PI, 14), 'rgba(255,255,255,0.45)', 0.8);
    fill(ov(-0.38, -0.78, 0.07, 0.04, 0, 2 * Math.PI, 12), '#ffffff');
    stroke(ov(0, 0.02, 0.985, 1.085, -0.3 * Math.PI, 0.2 * Math.PI, 20), `rgba(${G.spot},0.8)`, 1.4);
    // reflets sur la visière : liseré du bord haut, deux bandes obliques, reflet du projecteur
    stroke(VIS.slice(gold ? 40 : 2, gold ? 60 : 20).map(([u, v]) => [u * 0.95, v + 0.04]), 'rgba(255,255,255,0.35)', 0.7);
    const sh = 0.15 * Math.sin(t * 2);
    fill([[-0.62 + sh, -0.05], [-0.42 + sh, -0.32], [-0.3 + sh, -0.32], [-0.5 + sh, -0.05]], 'rgba(255,255,255,0.14)');
    fill([[-0.25 + sh, -0.05], [-0.12 + sh, -0.25], [-0.07 + sh, -0.25], [-0.2 + sh, -0.05]], 'rgba(255,255,255,0.1)');
    fill(ov(0.42, 0.2, 0.12, 0.05, 0, 2 * Math.PI, 12), `rgba(${G.spot},0.35)`);
    // LED : rangée animée sous la visière (argent), fine ligne ambrée au menton (or)
    const L = ['255,59,48', '255,211,78', '62,207,90', '127,214,255', '255,90,209'];
    if (!gold) for (let k = 0; k < 7; k++) {
      const [x, y] = Q([-0.42 + k * 0.14, 0.5 - 0.02 * Math.abs(k - 3)]), c = L[(k + Math.floor(t * 8)) % 5], w = r * 0.09;
      g.fillStyle = `rgba(${c},0.3)`; g.fillRect(x - w * 0.9, y - w * 0.6, w * 1.8, w * 1.2); g.fillStyle = `rgb(${c})`; g.fillRect(x - w / 2, y - w / 4, w, w / 2);
    } else for (let k = 0; k < 9; k++) {
      const [x, y] = Q([-0.32 + k * 0.08, 0.66]), on = (k + Math.floor(t * 10)) % 9 < 6;
      g.fillStyle = `rgba(255,190,60,${on ? 0.3 : 0.08})`; g.fillRect(x - 2, y - 1.6, 4, 3.2); if (on) { g.fillStyle = '#ffc94a'; g.fillRect(x - 1.1, y - 0.6, 2.2, 1.2); }
    }
    // étincelle du clin d'œil, sur la visière, du côté de l'œil fermé
    if (G.clin > 0.6) {
      const k = (G.clin - 0.6) / 0.4, [sx, sy] = Q([0.45, gold ? -0.2 : -0.26]), a = 7 * k;
      g.fillStyle = `rgba(255,255,255,${0.9 * k})`; g.beginPath(); g.moveTo(sx, sy - a); g.lineTo(sx + a * 0.18, sy - a * 0.18); g.lineTo(sx + a, sy); g.lineTo(sx + a * 0.18, sy + a * 0.18); g.lineTo(sx, sy + a); g.lineTo(sx - a * 0.18, sy + a * 0.18); g.lineTo(sx - a, sy); g.lineTo(sx - a * 0.18, sy - a * 0.18); g.closePath(); g.fill();
    }
    // nom sur l'afficheur à points, à côté du masque ; les lettres s'allument une à une
    const nom = SX.copy.daftcatNoms[i], cut = nom.lastIndexOf(' '), mot = nom.slice(0, cut), num = nom.slice(cut + 1);
    const rgb = gold ? '255,190,70' : '140,235,255', p = 2.5, x0 = i ? 14 : 196, n = Math.floor((G.u - 0.06) / 0.045);
    g.fillStyle = 'rgba(4,6,12,0.75)'; g.fillRect(x0 - 6, 52, (mot.length * 6 - 1) * p + 12, 86);
    g.strokeStyle = `rgba(${rgb},0.35)`; g.lineWidth = 0.5; g.strokeRect(x0 - 6, 52, (mot.length * 6 - 1) * p + 12, 86);
    matrice(g, mot, x0, 60, p, n, rgb);
    matrice(g, num, x0 + ((mot.length * 6 - 1) * p - 5 * 6) / 2, 88, 6, n >= mot.length ? 1 : 0, rgb);
    const fl = Math.max(0, 1 - G.u / 0.12); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.8})`; g.fillRect(0, 0, SX.W, SX.H); } // coupe franche, éclair
  }

  SX.defineScene({
    id: 'matrice', order: 6.5, duration: 10,
    draw(g, T, api) {
      g.fillStyle = '#000000'; g.fillRect(0, 0, SX.W, SX.H);
      if (T < PRE) {
        grosPlan(g, T);
        for (const k of [0, 1]) if (!api.still && T >= k + 0.55 && !api.fired.has('matrice:clin' + k)) { api.fired.add('matrice:clin' + k); api.audio.sfx('tink', 4 + k); }
        if (!api.still && !api.fired.has('matrice')) { api.fired.add('matrice'); api.audio.sfx('boom'); }
        return SX.fade(g, T, this.duration);
      }
      const t = T - PRE;
      const on = Math.min(1, t / 0.6), beat = Math.floor(t * BPM / 60), pulse = 1 - ((t * BPM / 60) % 1), dk = SX.matriceDisco(T);
      if (dk > 0) disco(g, t, dk, pulse);
      // sol lumineux en damier, qui pulse au rythme
      for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) {
        if (dk <= 0 || SX.hash(i * 7 + j * 13 + beat * 3) < 0.45) continue;
        g.fillStyle = `rgba(${COLORS[(i + j + beat) % 4]},${(0.2 + 0.35 * pulse) * dk})`;
        const y0 = 140 + j * 10, w = 20 + j * 2;
        g.fillRect(i * 20 - j * 2 + 1, y0, w - 2, 9);
      }
      // lasers qui balaient la salle depuis le haut
      for (let k = 0; k < 4; k++) {
        const a = Math.sin(t * 1.3 + k * 1.7) * 0.9, x0 = 40 + k * 80;
        g.strokeStyle = `rgba(${COLORS[k]},${0.35 * dk})`; g.lineWidth = 0.7;
        g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + Math.sin(a) * 260, Math.cos(a) * 260); g.stroke();
      }
      // projecteurs
      for (const [x, c] of [[110, COLORS[0]], [210, COLORS[1]]]) {
        g.fillStyle = `rgba(${c},${(0.08 + 0.06 * pulse) * on})`; g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x + 70 * (x < 160 ? 1 : -1) + 40, SX.H); g.lineTo(x + 70 * (x < 160 ? 1 : -1) - 40, SX.H); g.closePath(); g.fill();
      }
      // la caméra se rapproche lentement en tournant un peu
      const k = Math.min(1, t / 8), cam = P.camera([Math.sin(t * 0.35) * 0.55, 0.85, 2.9 - 0.45 * k], [0, 1.78, -0.45], 46); // contre-plongée
      const nod = SX.matriceHochement(T), nod2 = SX.matriceHochement(T + 0.06);
      const cats = [['argent', -0.5, M.djCat('argent', { nod, led: T < START ? 0 : beat })], ['or', 0.5, M.djCat('or', { nod: nod2, led: T < START ? 2 : beat + 2 })]];
      P.render(g, [...cats.map(([, x, m]) => P.transform(m, { s: S, t: [x, 0, Z] })), MIXER], cam, { light: [0.4, 0.6, 0.8], ambient: 0.35 + 0.35 * on, fog: '#000000', fogFar: 20 });
      for (const [h, x, m] of cats) liseres(g, m, x, cam, h === 'or', on);
      // la phrase apparaît, lettre après lettre, en haut
      if (t > 0.8) {
        const s = SX.copy.matrice, n = Math.min(s.length, Math.floor((t - 0.8) * 30)), x0 = (SX.W - SX.measure(g, s, { scale: 1 })) / 2;
        SX.text(g, s.slice(0, n), x0, 14, { color: '#7cf0a0', shadow: '#0a3a1a' }); // tapée à la machine, sans bouger
      }
      if (!api.still && !api.fired.has('matrice:boom2')) { api.fired.add('matrice:boom2'); api.audio.sfx('boom'); }
      SX.fade(g, T, this.duration);
    },
  });
})(globalThis.SX);
