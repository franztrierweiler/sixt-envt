// Plan 0 a — Les portes (3 s) : gros plan sur une porte de rame de type MF01 (ligne 9) qui s'ouvre.
// Caisse blanche à jupe gris foncé et filet vert jade, vantaux à grande vitre teintée, joints en caoutchouc noir,
// bouton d'ouverture vert à anneau lumineux, autocollant du lapin (sans texte), encadrement, seuil, quai.
// Derrière les vitres et l'ouverture : l'intérieur éclairé et onze voyageurs dessinés en 2D, sombres, à contre-jour.
(function (SX) {
  const P = SX.P3;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const face = (verts, c, e) => ({ verts, faces: [{ i: verts.map((_, k) => k), c, e }] });
  const rect = (x0, y0, x1, y1, z, c, e) => face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, e);
  // panneau percé d'une fenêtre : quatre rectangles autour du trou, et un cadre fin
  const framed = (x0, y0, x1, y1, w, z, c, frame) => [
    rect(x0, y0, x1, w[1], z, c), rect(x0, w[3], x1, y1, z, c), rect(x0, w[1], w[0], w[3], z, c), rect(w[2], w[1], x1, w[3], z, c),
    rect(w[0] - 0.03, w[1] - 0.03, w[2] + 0.03, w[1], z + 0.005, frame), rect(w[0] - 0.03, w[3], w[2] + 0.03, w[3] + 0.03, z + 0.005, frame),
    rect(w[0] - 0.03, w[1], w[0], w[3], z + 0.005, frame), rect(w[2], w[1], w[2] + 0.03, w[3], z + 0.005, frame)];
  const BLANC = '#e9ecee', JUPE = '#3b3f45', JADE = '#2aa58a', CADRE = '#8f979c', JOINT = '#101010';

  // Ouverture des vantaux, de 0 (fermés) à 1 (ouverts) : déverrouillage à 0,6 s, coulissement jusqu'à 1,9 s.
  SX.portesOuverture = (t) => ease((t - 0.7) / 1.2);

  // Voyageurs en 2D : type, position dans la voiture (x, z en m), sens, couleurs (assombries, à contre-jour).
  const dark = (c, k = 0.68) => { const n = parseInt(c.slice(1), 16), f = (v) => Math.round(v * (1 - k) + 14 * k).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  const PAX = [
    ['costume', -0.35, -1.4, 1, { corps: '#262b36', jambes: '#22262f', peau: '#a37b62', extra: '#8a2b2b' }],
    ['jeune', 0.45, -2.1, -1, { corps: '#3d6b9a', jambes: '#2b3550', peau: '#7a5340', extra: '#b0b0b0' }],
    ['agee', -2.3, -1.6, 1, { corps: '#6b5a72', jambes: '#3a3540', peau: '#c49a86', extra: '#5a4a3a' }],
    ['etudiante', 2.4, -1.7, -1, { corps: '#9a4a3a', jambes: '#2b3550', peau: '#c49a86', extra: '#3a2a20' }],
    ['telephone', 0.1, -3.0, 1, { corps: '#4a5a3a', jambes: '#2a2a2a', peau: '#8a6450', extra: '#4a7aa8' }],
    ['casquette', -1.1, -2.6, -1, { corps: '#a06a2a', jambes: '#3a3a3a', peau: '#5a3a2a', extra: '#c0392b' }],
    ['manteau', 1.3, -2.8, 1, { corps: '#5a4a3a', jambes: '#2a2a2a', peau: '#c49a86', extra: '#a03a5a' }],
    ['costume', 3.0, -2.4, -1, { corps: '#30343a', jambes: '#2a2e33', peau: '#c49a86', extra: '#2a4a8a' }],
    ['jeune', -3.0, -2.9, 1, { corps: '#7a2a4a', jambes: '#2a2a3a', peau: '#c49a86', extra: '#e0e0e0' }],
    ['lectrice', -1.8, -3.2, 1, { corps: '#2a4a5a', jambes: '#3a3a3a', peau: '#a37b62', extra: '#d8d0b8' }],
    ['enfant', 1.0, -1.5, -1, { corps: '#d0a030', jambes: '#3a4a6a', peau: '#c49a86', extra: '#d04a4a' }],
  ].map(([type, x, z, dir, c]) => ({ type, x, z, dir, colors: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, dark(v)])) }));
  SX.portesVoyageurs = () => PAX;

  // Dessin d'un voyageur : pieds en (x, y), hauteur h en pixels. Silhouette détaillée mais sombre (contre-jour) :
  // tête ovale avec oreilles, nez, yeux, cheveux ; cou, épaules arrondies, deux bras et mains ; vêtements selon le type
  // (costume à revers et cravate, trench ceinturé, manteau long, doudoune, sweat à capuche, jupe) ; chapeaux variés
  // (feutre, béret, bonnet à pompon, casquette, cloche), écharpes, lunettes, sacs, casque audio, canne, journal.
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + k)))).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  const LOOK = { // tenue de chaque type : haut, bas, chapeau, cheveux, accessoires
    costume: { top: 'veste', hat: null, hair: 'court', acc: ['cravate', 'mallette'] },
    jeune: { top: 'capuche', hat: null, hair: 'court', acc: ['casque', 'sacados'] },
    agee: { top: 'long', hat: 'cloche', hair: 'gris', acc: ['canne', 'lunettes', 'echarpe'] },
    etudiante: { top: 'pull', bas: 'jupe', hat: 'beret', hair: 'long', acc: ['tote'] },
    telephone: { top: 'doudoune', hat: null, hair: 'court', acc: ['phone'] },
    casquette: { top: 'doudoune', hat: 'casquette', hair: 'court', acc: [] },
    manteau: { top: 'trench', hat: 'feutre', hair: 'court', acc: ['echarpe'] },
    lectrice: { top: 'long', bas: 'jupe', hat: null, hair: 'chignon', acc: ['journal', 'lunettes'] },
    enfant: { top: 'doudoune', hat: 'bonnet', hair: 'court', acc: [] },
  };
  function pax(g, p, x, y, h, t) {
    const c = p.colors, d = p.dir, idx = PAX.indexOf(p), r = (k) => SX.hash(idx * 3.3 + k);
    const look = Object.assign({}, LOOK[p.type]);
    if (p.type === 'costume' && idx > 3) look.hat = 'feutre'; // le second costume porte un feutre
    if (p.type === 'enfant') h *= 0.62;
    const U = h, sway = Math.sin(t * 1.3 + r(1) * 6) * U * 0.008, bend = p.type === 'agee' ? U * 0.05 : 0;
    const fill = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); };
    const oval = (cx, cy, rx, ry, col) => { g.fillStyle = col; g.beginPath(); if (g.ellipse) g.ellipse(cx, cy, Math.max(0.3, rx), Math.max(0.3, ry), 0, 0, Math.PI * 2); else g.arc(cx, cy, Math.max(0.3, (rx + ry) / 2), 0, Math.PI * 2); g.fill(); };
    const line = (col, w, pts) => { g.strokeStyle = col; g.lineWidth = Math.max(0.4, w); g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke(); };
    const body = c.corps, bodyD = shade(body, -0.35), bodyL = shade(body, 0.3), legs = c.jambes, skin = c.peau, skinD = shade(skin, -0.3);
    const X = (k) => x + k * U, Y = (k) => y - k * U; // repère du personnage (k en fraction de sa taille)
    const top = x + sway + d * bend; // haut du corps, penché pour la vieille dame
    const T = (k) => top + k * U;
    const coatLow = { long: 0.2, trench: 0.28, veste: 0.44, capuche: 0.46, pull: 0.5, doudoune: 0.44 }[look.top];
    // chaussures et jambes (ou jupe et collants)
    const shoe = p.type === 'jeune' ? dark('#e0e0e0', 0.5) : '#0e0e10';
    for (const s of [-1, 1]) {
      const lx = X(s * 0.045);
      if (look.bas === 'jupe') line(shade(legs, -0.2), U * 0.035, [[lx, Y(0.03)], [lx + (T(0) - x) * 0.3, Y(0.36)]]);
      else fill(s < 0 ? legs : shade(legs, -0.15), [[lx - U * 0.038, Y(0.03)], [lx + U * 0.038, Y(0.03)], [lx + U * 0.042 + (T(0) - x) * 0.3, Y(0.5)], [lx - U * 0.042 + (T(0) - x) * 0.3, Y(0.5)]]);
      oval(lx + d * U * 0.015, Y(0.018), U * 0.05, U * 0.02, shoe);
    }
    if (look.bas === 'jupe') fill(shade(legs, 0.1), [[T(-0.075), Y(0.56)], [T(0.075), Y(0.56)], [X(0.11), Y(0.3)], [X(-0.11), Y(0.3)]]);
    // sac à dos (derrière le corps)
    if (look.acc.includes('sacados')) fill(dark('#2a2a2a', 0.2), [[T(-d * 0.1 - 0.06), Y(0.82)], [T(-d * 0.1 + 0.06), Y(0.82)], [T(-d * 0.1 + 0.07), Y(0.52)], [T(-d * 0.1 - 0.07), Y(0.52)]]);
    // bras arrière (sombre)
    const arm = (s, col, hand, end) => {
      const sx = T(s * 0.12), sy = Y(0.8), ex = end ? end[0] : X(s * 0.15), ey = end ? end[1] : Y(0.5);
      line(col, U * 0.06, [[sx, sy], [(sx + ex) / 2 + s * U * 0.01, (sy + ey) / 2], [ex, ey]]);
      if (hand) oval(ex, ey + U * 0.015, U * 0.022, U * 0.026, skin);
    };
    arm(-d, bodyD, true);
    // torse et manteau : épaules arrondies, taille, bas qui s'évase pour les manteaux
    const flare = coatLow < 0.4 ? 0.15 : 0.11;
    fill(body, [[T(-0.1), Y(0.84)], [T(0.1), Y(0.84)], [T(0.135), Y(0.8)], [T(0.12), Y(0.6)], [X(flare), Y(coatLow)], [X(-flare), Y(coatLow)], [T(-0.12), Y(0.6)], [T(-0.135), Y(0.8)]]);
    if (look.top === 'doudoune') for (let k = 1; k < 5; k++) line(bodyD, U * 0.008, [[T(-0.12), Y(0.84 - k * 0.09)], [T(0.12), Y(0.84 - k * 0.09)]]); // matelassage
    if (look.top === 'veste' || look.top === 'trench' || look.top === 'long') { // revers, boutonnage
      fill('#d9d9d4', [[T(-0.03), Y(0.84)], [T(0.03), Y(0.84)], [T(0), Y(0.7)]].map(([a, b]) => [a, b]).map(([a, b]) => [a, b]));
      if (look.acc.includes('cravate')) fill(c.extra, [[T(-0.012), Y(0.83)], [T(0.012), Y(0.83)], [T(0.016), Y(0.66)], [T(0), Y(0.63)], [T(-0.016), Y(0.66)]]);
      fill(bodyD, [[T(-0.1), Y(0.84)], [T(-0.03), Y(0.84)], [T(0), Y(0.7)], [T(-0.06), Y(0.72)]]);
      fill(bodyD, [[T(0.1), Y(0.84)], [T(0.03), Y(0.84)], [T(0), Y(0.7)], [T(0.06), Y(0.72)]]);
      for (let k = 0; k < (look.top === 'veste' ? 2 : 4); k++) oval(T(0.02 * d), Y(0.66 - k * 0.08), U * 0.008, U * 0.008, bodyL);
    }
    if (look.top === 'trench') { fill(bodyD, [[T(-0.12), Y(0.56)], [T(0.12), Y(0.56)], [T(0.12), Y(0.53)], [T(-0.12), Y(0.53)]]); oval(T(0.02), Y(0.545), U * 0.014, U * 0.012, bodyL); } // ceinture
    if (look.top === 'capuche') { fill(bodyD, [[T(-0.09), Y(0.85)], [T(0.09), Y(0.85)], [T(0.06), Y(0.79)], [T(-0.06), Y(0.79)]]); fill(bodyD, [[T(-0.06), Y(0.62)], [T(0.06), Y(0.62)], [T(0.07), Y(0.53)], [T(-0.07), Y(0.53)]]); line(bodyL, U * 0.005, [[T(-0.02), Y(0.8)], [T(-0.02), Y(0.72)]]); line(bodyL, U * 0.005, [[T(0.02), Y(0.8)], [T(0.02), Y(0.72)]]); } // capuche, poche, cordons
    if (look.top === 'pull') for (let k = 0; k < 3; k++) line(bodyD, U * 0.006, [[T(-0.11), Y(0.53 + k * 0.012)], [T(0.11), Y(0.53 + k * 0.012)]]); // côtes
    // sacs et bandoulières
    if (look.acc.includes('sacados')) for (const s of [-1, 1]) line(bodyD, U * 0.016, [[T(s * 0.06), Y(0.84)], [T(s * 0.08), Y(0.62)]]);
    if (look.acc.includes('tote')) { line(c.extra, U * 0.01, [[T(-d * 0.09), Y(0.83)], [X(-d * 0.16), Y(0.6)]]); fill(c.extra, [[X(-d * 0.11 - 0.05), Y(0.62)], [X(-d * 0.11 + 0.06), Y(0.62)], [X(-d * 0.11 + 0.07), Y(0.44)], [X(-d * 0.11 - 0.06), Y(0.44)]]); }
    // bras avant, objet tenu
    if (look.acc.includes('phone')) { arm(d, bodyL, false, [T(d * 0.06), Y(0.86)]); fill(c.extra, [[T(d * 0.045), Y(0.9)], [T(d * 0.075), Y(0.9)], [T(d * 0.075), Y(0.85)], [T(d * 0.045), Y(0.85)]]); oval(T(d * 0.06), Y(0.85), U * 0.02, U * 0.022, skin); }
    else if (look.acc.includes('journal')) { arm(d, bodyL, true, [T(d * 0.04), Y(0.66)]); fill(c.extra, [[T(-0.06), Y(0.74)], [T(0.1 * d + 0.02), Y(0.75)], [T(0.1 * d + 0.03), Y(0.62)], [T(-0.05), Y(0.62)]]); for (let k = 0; k < 4; k++) line(shade(c.extra, -0.4), U * 0.004, [[T(-0.04), Y(0.72 - k * 0.025)], [T(0.06), Y(0.72 - k * 0.025)]]); }
    else arm(d, bodyL, true);
    if (look.acc.includes('mallette')) { fill(dark('#3a2a1a', 0.3), [[X(d * 0.12), Y(0.48)], [X(d * 0.27), Y(0.48)], [X(d * 0.27), Y(0.36)], [X(d * 0.12), Y(0.36)]]); line(dark('#3a2a1a', 0.3), U * 0.008, [[X(d * 0.17), Y(0.48)], [X(d * 0.17), Y(0.5)], [X(d * 0.22), Y(0.5)], [X(d * 0.22), Y(0.48)]]); }
    if (look.acc.includes('canne')) line(dark('#6a4a2a', 0.4), U * 0.014, [[X(d * 0.16), Y(0.5)], [X(d * 0.24), Y(0)]]);
    // cou, écharpe
    const hx = T(0), hy = Y(0.925);
    fill(skinD, [[T(-0.022), Y(0.88)], [T(0.022), Y(0.88)], [T(0.022), Y(0.83)], [T(-0.022), Y(0.83)]]);
    if (look.acc.includes('echarpe')) { fill(c.extra, [[T(-0.06), Y(0.875)], [T(0.06), Y(0.875)], [T(0.07), Y(0.83)], [T(-0.07), Y(0.83)]]); fill(shade(c.extra, -0.25), [[T(d * 0.02), Y(0.84)], [T(d * 0.05), Y(0.84)], [T(d * 0.055), Y(0.7)], [T(d * 0.025), Y(0.7)]]); }
    // tête : cheveux longs derrière, oreilles, visage, traits
    const hair = dark(look.hair === 'gris' ? '#9a9a9a' : ['#2a1a10', '#4a3020', '#1a1a1a', '#6a4a2a'][Math.floor(r(2) * 4)], 0.3);
    const rx = U * 0.052, ry = U * 0.066;
    if (look.hair === 'long') fill(hair, [[hx - rx * 1.15, hy - ry * 0.4], [hx + rx * 1.15, hy - ry * 0.4], [hx + rx * 1.3, hy + ry * 2.1], [hx - rx * 1.3, hy + ry * 2.1]]);
    for (const s of [-1, 1]) oval(hx + s * rx, hy + ry * 0.05, rx * 0.22, ry * 0.25, skinD);
    oval(hx, hy, rx, ry, skin);
    oval(hx, hy + ry * 0.55, rx * 0.75, ry * 0.4, shade(skin, -0.08)); // mâchoire
    for (const s of [-1, 1]) oval(hx + s * rx * 0.4 + d * rx * 0.12, hy - ry * 0.05, rx * 0.13, ry * 0.08, '#0c0c0e'); // yeux
    fill(skinD, [[hx + d * rx * 0.12, hy - ry * 0.05], [hx + d * rx * 0.35, hy + ry * 0.3], [hx + d * rx * 0.05, hy + ry * 0.3]]); // nez
    line(shade(skin, -0.45), U * 0.006, [[hx - rx * 0.25 + d * rx * 0.1, hy + ry * 0.55], [hx + rx * 0.25 + d * rx * 0.1, hy + ry * 0.55]]); // bouche
    if (look.acc.includes('lunettes')) for (const s of [-1, 1]) { g.strokeStyle = '#0c0c0e'; g.lineWidth = Math.max(0.4, U * 0.006); g.beginPath(); g.arc(hx + s * rx * 0.4 + d * rx * 0.12, hy - ry * 0.05, rx * 0.3, 0, Math.PI * 2); g.stroke(); }
    // cheveux du dessus
    if (look.hair === 'court' || look.hair === 'long') fill(hair, [[hx - rx * 1.05, hy - ry * 0.05], [hx - rx * 0.95, hy - ry * 0.75], [hx, hy - ry * 1.08], [hx + rx * 0.95, hy - ry * 0.75], [hx + rx * 1.05, hy - ry * 0.05], [hx + rx * 0.6, hy - ry * 0.55], [hx - rx * 0.4, hy - ry * 0.6]]);
    if (look.hair === 'gris') for (const s of [-1, 1]) oval(hx + s * rx * 0.95, hy - ry * 0.1, rx * 0.25, ry * 0.35, hair);
    if (look.hair === 'chignon') { fill(hair, [[hx - rx * 1.02, hy - ry * 0.1], [hx - rx * 0.9, hy - ry * 0.8], [hx, hy - ry * 1.05], [hx + rx * 0.9, hy - ry * 0.8], [hx + rx * 1.02, hy - ry * 0.1], [hx, hy - ry * 0.6]]); oval(hx - d * rx * 0.3, hy - ry * 1.15, rx * 0.45, ry * 0.32, hair); }
    // chapeaux
    const hc = c.extra, hcD = shade(hc, -0.3);
    if (look.hat === 'feutre') { const fc = p.type === 'manteau' ? dark('#3a3530', 0.3) : dark('#2a2a2e', 0.3); oval(hx, hy - ry * 0.75, rx * 1.75, ry * 0.2, fc); fill(fc, [[hx - rx * 0.95, hy - ry * 0.75], [hx + rx * 0.95, hy - ry * 0.75], [hx + rx * 0.8, hy - ry * 1.5], [hx, hy - ry * 1.35], [hx - rx * 0.8, hy - ry * 1.5]]); fill(shade(fc, -0.4), [[hx - rx * 0.95, hy - ry * 0.75], [hx + rx * 0.95, hy - ry * 0.75], [hx + rx * 0.93, hy - ry * 0.9], [hx - rx * 0.93, hy - ry * 0.9]]); }
    if (look.hat === 'cloche') { oval(hx, hy - ry * 0.55, rx * 1.45, ry * 0.32, hc); oval(hx, hy - ry * 0.85, rx * 1.05, ry * 0.55, hc); fill(hcD, [[hx - rx * 1.05, hy - ry * 0.65], [hx + rx * 1.05, hy - ry * 0.65], [hx + rx * 1.05, hy - ry * 0.78], [hx - rx * 1.05, hy - ry * 0.78]]); }
    if (look.hat === 'beret') { oval(hx - d * rx * 0.2, hy - ry * 0.85, rx * 1.3, ry * 0.38, hc); oval(hx - d * rx * 0.2, hy - ry * 1.15, rx * 0.12, ry * 0.12, hcD); }
    if (look.hat === 'bonnet') { oval(hx, hy - ry * 0.55, rx * 1.12, ry * 0.85, hc); fill(hcD, [[hx - rx * 1.12, hy - ry * 0.45], [hx + rx * 1.12, hy - ry * 0.45], [hx + rx * 1.1, hy - ry * 0.25], [hx - rx * 1.1, hy - ry * 0.25]]); oval(hx, hy - ry * 1.45, rx * 0.35, rx * 0.35, '#d8d8d8'); }
    if (look.hat === 'casquette') { oval(hx, hy - ry * 0.65, rx * 1.08, ry * 0.6, hc); fill(hcD, [[hx + d * rx * 0.4, hy - ry * 0.45], [hx + d * rx * 1.9, hy - ry * 0.4], [hx + d * rx * 1.9, hy - ry * 0.3], [hx + d * rx * 0.4, hy - ry * 0.3]]); }
    if (look.acc.includes('casque')) { line(c.extra, U * 0.012, [[hx - rx * 1.1, hy], [hx - rx * 1.0, hy - ry * 0.9], [hx, hy - ry * 1.2], [hx + rx * 1.0, hy - ry * 0.9], [hx + rx * 1.1, hy]]); for (const s of [-1, 1]) oval(hx + s * rx * 1.1, hy, rx * 0.3, ry * 0.32, shade(c.extra, -0.3)); }
  }

  // Caisse, vantaux et détails à l'instant d'ouverture o (0 → 1).
  function portes(o) {
    const parts = [];
    for (const sd of [-1, 1]) { // panneaux de caisse percés d'une grande fenêtre, de part et d'autre de la porte
      const [x0, x1] = sd < 0 ? [-4.5, -0.86] : [0.86, 4.5], wx = sd < 0 ? [-3.5, -1.3] : [1.3, 3.5];
      parts.push(...framed(x0, 0.2, x1, 2.2, [wx[0], 1.0, wx[1], 1.95], 0.02, BLANC, '#555b60'));
      parts.push(rect(x0, 0, x1, 0.2, 0.02, JUPE), rect(sd < 0 ? -0.86 : 0.8, 0, sd < 0 ? -0.8 : 0.86, 2.2, 0.03, CADRE)); // jupe, montant
    }
    parts.push(rect(-4.5, 2.2, 4.5, 2.32, 0.02, JADE), rect(-4.5, 2.32, 4.5, 3.3, 0.02, BLANC), rect(-0.86, 2.12, 0.86, 2.2, 0.03, CADRE));
    const caisse = parts.splice(0);
    for (const sd of [-1, 1]) { // vantaux : glissent derrière la caisse
      const x = (sd < 0 ? -0.8 : 0) + sd * 0.8 * o, w = 0.8, z = -0.06, lead = sd < 0 ? x + w : x;
      parts.push(...framed(x, 0, x + w, 2.12, [x + 0.14, 0.95, x + w - 0.14, 1.9], z, BLANC, '#555b60'));
      parts.push(rect(lead - 0.025, 0, lead + 0.025, 2.12, z + 0.01, JOINT)); // joint en caoutchouc
      // autocollant du lapin (fond clair, tête et oreilles roses)
      const sx = x + (sd < 0 ? 0.18 : 0.42);
      parts.push(rect(sx, 0.55, sx + 0.2, 0.75, z + 0.01, '#f2efe6'), rect(sx + 0.06, 0.58, sx + 0.14, 0.65, z + 0.015, '#e86a9a'),
        rect(sx + 0.06, 0.65, sx + 0.08, 0.72, z + 0.015, '#e86a9a'), rect(sx + 0.12, 0.65, sx + 0.14, 0.72, z + 0.015, '#e86a9a'));
      if (sd > 0) { // bouton d'ouverture : anneau vert lumineux sur fond sombre
        const bx = x + 0.2, by = 1.25;
        parts.push(face([...Array(8).keys()].map((k) => [bx + 0.07 * Math.cos(k * Math.PI / 4), by + 0.07 * Math.sin(k * Math.PI / 4), z + 0.012]), '#3ecf5a', true));
        parts.push(face([...Array(8).keys()].map((k) => [bx + 0.045 * Math.cos(k * Math.PI / 4), by + 0.045 * Math.sin(k * Math.PI / 4), z + 0.016]), '#1c1f22'));
      }
    }
    return { caisse: P.merge(...caisse), vantaux: P.merge(...parts) };
  }
  SX.portesDetails = (o) => { const d = portes(o); return P.merge(d.vantaux, d.caisse); };

  let FIXE = null;
  function fixe() {
    if (FIXE) return FIXE;
    FIXE = {
      interieur: P.merge(
        rect(-4.5, 0, 4.5, 2.4, -3.6, '#d8cfae', true), // paroi du fond éclairée
        rect(-3.2, 1.0, -0.8, 1.95, -3.58, '#1a2026'), rect(0.8, 1.0, 3.2, 1.95, -3.58, '#1a2026'), // vitres d'en face (tunnel noir)
        face([[-4.5, 0, 0], [4.5, 0, 0], [4.5, 0, -3.6], [-4.5, 0, -3.6]], '#4a4640'),
        face([[-4.5, 2.4, -3.6], [4.5, 2.4, -3.6], [4.5, 2.4, 0], [-4.5, 2.4, 0]], '#fff4d0', true),
        P.box([-0.6, 0, -0.5], [-0.55, 2.4, -0.45], '#b9bec2'), P.box([0.55, 0, -0.5], [0.6, 2.4, -0.45], '#b9bec2'), // barres de maintien
        P.box([-4.5, 2.0, -0.55], [4.5, 2.04, -0.5], '#b9bec2'),
        ...[-3.2, -2.4, 2.4, 3.2].map((x) => P.box([x - 0.3, 0.45, -3.55], [x + 0.3, 0.52, -3.1], '#2f6a8a'))), // strapontins
      quai: P.merge(
        face([[-6, -0.02, 0.18], [6, -0.02, 0.18], [6, -0.02, 5], [-6, -0.02, 5]], '#5a544e'),
        face([[-6, -0.015, 0.18], [6, -0.015, 0.18], [6, -0.015, 0.32], [-6, -0.015, 0.32]], '#e8e4d8'), // bord du quai
        face([[-6, -0.012, 0.5], [6, -0.012, 0.5], [6, -0.012, 0.85], [-6, -0.012, 0.85]], '#a6a39a'), // bande podotactile
        face([[-0.86, 0, 0.03], [0.86, 0, 0.03], [0.86, 0, 0.16], [-0.86, 0, 0.16]], '#9aa0a4')), // seuil
    };
    return FIXE;
  }

  SX.defineScene({
    id: 'portes', order: 0.25, duration: 3,
    draw(g, t, api) {
      g.fillStyle = '#08080b'; g.fillRect(0, 0, SX.W, SX.H);
      const o = SX.portesOuverture(t), f = fixe();
      const cam = P.camera([0.3, 1.2, 4.4 - 0.6 * ease(t / 3)], [0, 1.1, -1], 60);
      const ro = { light: [0.2, 0.7, 0.7], ambient: 0.35, fog: '#08080b', fogFar: 30 };
      P.render(g, [f.interieur], cam, ro);
      // voyageurs, du fond vers l'avant
      for (const p of PAX.slice().sort((a, b) => a.z - b.z)) {
        const foot = P.project([p.x, 0, p.z], cam), head = P.project([p.x, 1.7, p.z], cam);
        if (foot && head) pax(g, p, foot[0], foot[1], foot[1] - head[1], t);
      }
      // vitres teintées : un voile sur l'intérieur, vu à travers les fenêtres de la caisse
      P.render(g, [f.quai], cam, ro);
      const d = portes(o);
      P.render(g, [d.vantaux], cam, ro); // d'abord les vantaux, que la caisse recouvre en s'ouvrant
      P.render(g, [d.caisse], cam, ro);
      // anneau du bouton qui clignote avant l'ouverture
      if (t < 0.7 && Math.floor(t * 6) % 2 === 0) {
        const b = P.project([0.2, 1.25, -0.04], cam);
        if (b) { g.fillStyle = 'rgba(62,207,90,0.6)'; g.beginPath(); g.arc(b[0], b[1], 3, 0, Math.PI * 2); g.fill(); }
      }
      if (!api.still && t >= 0.5 && !api.fired.has('portes')) { api.fired.add('portes'); api.audio.sfx('portes'); }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
