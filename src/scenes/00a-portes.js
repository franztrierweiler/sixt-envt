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

  // Dessin d'un voyageur : pieds en (x, y), hauteur h en pixels.
  function pax(g, p, x, y, h, t) {
    const c = p.colors, d = p.dir, r = (k) => SX.hash(PAX.indexOf(p) * 3.3 + k);
    if (p.type === 'enfant') h *= 0.62;
    const sway = Math.sin(t * 1.3 + r(1) * 6) * h * 0.008, hunch = p.type === 'agee' ? h * 0.06 : 0;
    const hr = h * 0.068, hx = x + sway + d * hunch, hy = y - h + hr + (p.type === 'agee' ? h * 0.04 : 0);
    const R = (x0, y0, w, hh, col) => { g.fillStyle = col; g.fillRect(x0, y0, Math.max(1, w), Math.max(1, hh)); };
    const long = p.type === 'manteau' || p.type === 'agee';
    // jambes, chaussures
    R(x - h * 0.07, y - h * 0.47, h * 0.06, h * 0.47, c.jambes); R(x + h * 0.01, y - h * 0.47, h * 0.06, h * 0.47, c.jambes);
    R(x - h * 0.08, y - h * 0.03, h * 0.08, h * 0.03, p.type === 'jeune' ? dark('#e0e0e0', 0.5) : '#0e0e10'); R(x + h * 0.01, y - h * 0.03, h * 0.08, h * 0.03, p.type === 'jeune' ? dark('#e0e0e0', 0.5) : '#0e0e10');
    // sac à dos (derrière), torse, manteau long
    if (p.type === 'jeune') R(x - d * h * 0.16 - h * 0.05, y - h * 0.8, h * 0.1, h * 0.26, dark('#2a2a2a', 0.2));
    R(x - h * 0.11 + d * hunch * 0.5, y - h * 0.83, h * 0.22, long ? h * 0.6 : h * 0.38, c.corps);
    if (p.type === 'costume') { R(x - h * 0.02, y - h * 0.82, h * 0.04, h * 0.12, dark('#e8e8e8', 0.5)); R(x - h * 0.01, y - h * 0.8, h * 0.02, h * 0.1, c.extra); }
    if (p.type === 'manteau') R(x - h * 0.1, y - h * 0.84, h * 0.2, h * 0.05, c.extra); // écharpe
    // bras
    if (p.type === 'telephone') { R(hx + d * h * 0.06, hy - hr * 0.2, h * 0.04, h * 0.2, c.corps); R(hx + d * h * 0.06, hy - hr * 0.6, h * 0.025, h * 0.05, c.extra); }
    else R(x + d * h * 0.1, y - h * 0.8, h * 0.05, h * 0.34, c.corps);
    if (p.type === 'costume') R(x + d * h * 0.1 - h * 0.04, y - h * 0.48, h * 0.14, h * 0.1, dark('#3a2a1a', 0.3)); // attaché-case
    if (p.type === 'etudiante') R(x - d * h * 0.14 - h * 0.04, y - h * 0.6, h * 0.1, h * 0.14, c.extra); // tote bag
    if (p.type === 'lectrice') R(x + d * h * 0.05, y - h * 0.68, h * 0.12, h * 0.09, c.extra); // journal
    if (p.type === 'agee') { g.strokeStyle = dark('#6a4a2a', 0.4); g.lineWidth = Math.max(0.6, h * 0.015); g.beginPath(); g.moveTo(x + d * h * 0.16, y - h * 0.5); g.lineTo(x + d * h * 0.22, y); g.stroke(); } // canne
    // tête, cheveux, accessoires
    g.fillStyle = c.peau; g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
    const hair = dark(['#2a1a10', '#4a3020', '#1a1a1a', '#8a8a8a'][Math.floor(r(2) * 4)], 0.3);
    if (p.type === 'etudiante') R(hx - hr * 1.1, hy - hr, hr * 2.2, hr * 2.6, hair);
    else if (p.type === 'agee') { R(hx - hr * 1.3, hy - hr * 1.2, hr * 2.6, hr * 0.5, c.extra); R(hx - hr * 0.8, hy - hr * 1.7, hr * 1.6, hr * 0.6, c.extra); } // chapeau
    else if (p.type === 'casquette') { R(hx - hr, hy - hr * 1.1, hr * 2, hr * 0.7, c.extra); R(hx + d * hr * 0.6, hy - hr * 0.6, d * hr * 0.9, hr * 0.25, c.extra); }
    else R(hx - hr, hy - hr * 1.05, hr * 2, hr * 0.6, hair);
    if (p.type === 'jeune') { g.strokeStyle = c.extra; g.lineWidth = Math.max(0.5, h * 0.012); g.beginPath(); g.arc(hx, hy, hr * 1.15, Math.PI, 0); g.stroke(); } // casque audio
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
