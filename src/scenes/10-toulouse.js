// Plan 10 — La Garonne à vélo (7 s) : Sixtine traverse le fleuve sur un pont de briques, les deux chattes dans le
// panier. Vue en trois-quarts depuis l'aval, au-dessus du parapet. Le pont, d'inspiration toulousaine : arches en anse
// de panier, voussoirs alternant brique et pierre sous un bandeau de pierre, piles à avant-becs cerclés d'assises de
// pierre, grands oculi entourés de briques rayonnantes au-dessus des piles, corniche à denticules, parapet à balustres
// sur socle de brique, lampadaires allumés. L'appareillage (assises, joints clairs, briques de teintes variées) est
// dessiné en 2D sur les faces projetées. Sous le pont la Garonne et ses reflets, une péniche qui sort d'une arche, un
// bateau d'aviron ; quais de brique ; au fond, les façades roses et un dôme vert-de-gris, le soleil du soir.
(function (SX) {
  const P = SX.P3, M = SX.M, SPEED = 3.2, X0 = -11;
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const LIGHT = { light: [-0.45, 0.55, 0.75], ambient: 0.6, fog: '#f2c9a8', fogFar: 160 }; // soleil bas, de face : la brique s'allume
  const BRIQUE = '#c4573f', BRIQUE2 = '#ad4736', BRIQUE3 = '#963c30', PIERRE = '#efe0c6', PIERRE2 = '#e2cfae', FONTE = '#2a3530';
  const WY = -7.5, PER = 17, PW = 4.2, ZF = 2.6, ZB = 7.05; // niveau de l'eau, pas des piles, largeur d'une pile, demi-largeur du pont, du tablier vers l'amont
  // Le tablier déborde vers l'amont (côté jamais vu) pour donner deux voies. De l'aval vers l'amont : trottoir, piste cyclable (Sixtine en z = 0,9), voie de droite, ligne axiale, voie d'en face, trottoir.
  const VOIE = { trottoir: 1.8, piste: 0.25, axe: -3.25, bord: -6.25 };
  const NAISS = -6.0, CLEF = -2.85, DEMI = (PER - PW) / 2, HB = CLEF - NAISS; // arche : naissance, clef, demi-ouverture, flèche
  const TV = 0.7, TB = 0.16, NV = 23, NI = 24, NT = 12; // épaisseur des voussoirs, du bandeau ; voussoirs (clef au milieu), pans d'intrados, de tympan
  const CORN = -0.5, DENT = -0.78, OC = -3.45, OR = 0.95, OR2 = 1.42; // corniche, denticules ; oculus : centre, trou, briques rayonnantes
  const AB = 1.9, ABH = -5.65; // saillie et hauteur des avant-becs
  SX.TOULOUSE_PONT = { WY, PER, PW, ZF, ZB, VOIE, CLEF, NAISS, DEMI, TV, TB, NV, OC, OR2, DENT, piles: [-3, -2, -1, 0, 1, 2, 3].map((k) => k * PER) };

  // Volume fermé (pour l'élimination des faces cachées) : ajoute le centre des sommets comme centre de chaque face.
  const ferme = (m) => {
    const c = [0, 1, 2].map((k) => m.verts.reduce((s, v) => s + v[k], 0) / m.verts.length);
    m.verts.push(c); m.faces.forEach((f) => { f.ci = m.verts.length - 1; }); return m;
  };
  const tranche = (xa, ya, xb, yb, top, c) => ferme(P.prism([[xa, ya], [xb, yb], [xb, top], [xa, top]], -ZF, ZF, c));
  const plat = (pts, c) => ({ verts: pts, faces: [{ i: pts.map((_, k) => k), c }] }); // face plane, visible des deux côtés
  // Prisme vertical de base (x, z) entre y0 et y1.
  const prismeY = (base, y0, y1, c) => {
    const n = base.length, verts = [...base.map(([x, z]) => [x, y0, z]), ...base.map(([x, z]) => [x, y1, z])];
    const faces = [{ i: base.map((_, k) => k), c }, { i: base.map((_, k) => n + k), c }];
    for (let k = 0; k < n; k++) faces.push({ i: [k, (k + 1) % n, n + (k + 1) % n, n + k], c });
    return ferme({ verts, faces });
  };
  // Anse de panier à trois centres : deux petits arcs de rayon r (60°) aux naissances, un grand arc de rayon R au
  // milieu, tangents entre eux. Les joints des voussoirs suivent les rayons, donc sont normaux à l'intrados, et les
  // courbes décalées (extrados, bandeau) sont exactement parallèles.
  const ANSE = (() => {
    const phi = Math.PI / 3, d = (DEMI - HB) / (Math.sin(phi) + Math.cos(phi) - 1), R = DEMI + d * (1 - Math.cos(phi)), r = R - d;
    return { phi, R, r, L1: r * phi, L2: R * (Math.PI - 2 * phi), L: 2 * r * phi + R * (Math.PI - 2 * phi) };
  })();
  // Point de l'arche centrée en c à l'abscisse curviligne relative u (0 : naissance gauche, 1 : naissance droite),
  // décalé de e vers l'extrados.
  const arc = (c, u, e) => {
    const { phi, R, r, L1, L2, L } = ANSE, s = u * L;
    const [cx, cy, rad, th] = s <= L1 ? [c - DEMI + r, NAISS, r, Math.PI - s / r]
      : s <= L1 + L2 ? [c, NAISS + HB - R, R, Math.PI - phi - (s - L1) / R] : [c + DEMI - r, NAISS, r, phi - (s - L1 - L2) / r];
    return [cx + (rad + e) * Math.cos(th), cy + (rad + e) * Math.sin(th)];
  };
  SX.TOULOUSE_PONT.arc = arc; SX.TOULOUSE_PONT.ANSE = ANSE;
  // Demi-largeur de l'ouverture (arche, voussoirs et bandeau) à la hauteur y.
  const ouverture = (y) => {
    const { phi, R, r } = ANSE, e = TV + TB, dy = y - NAISS;
    if (dy < 0) return DEMI;
    if (dy <= (r + e) * Math.sin(phi)) return DEMI - r + Math.sqrt((r + e) ** 2 - dy * dy);
    const yy = y - (NAISS + HB - R);
    return yy >= R + e ? 0 : Math.sqrt((R + e) ** 2 - yy * yy);
  };

  // Avant-bec : prisme triangulaire contre la pile, assises de brique cerclées de pierre, chapeau de pierre.
  const BANDES = [[WY - 0.3, -6.85, BRIQUE2], [-6.85, -6.6, PIERRE2], [-6.6, ABH - 0.24, BRIQUE2], [ABH - 0.24, ABH, PIERRE]];
  const pierreBec = (y) => BANDES.some(([a, b, c]) => c !== BRIQUE2 && y > a && y < b);
  const avantBec = (p) => P.merge(...BANDES.map(([y0, y1, c]) => prismeY([[p - PW / 2, ZF], [p, ZF + AB], [p + PW / 2, ZF]], y0, y1, c)),
    ferme({ verts: [[p - PW / 2, ABH, ZF], [p, ABH, ZF + AB], [p + PW / 2, ABH, ZF], [p, ABH + 0.7, ZF]],
      faces: [{ i: [0, 1, 3], c: PIERRE }, { i: [1, 2, 3], c: PIERRE }, { i: [0, 2, 1], c: PIERRE }] }));
  // Oculus : trou sombre (le jour passe au fond), couronne de briques rayonnantes et quatre claveaux de pierre.
  const oculus = (p) => {
    const z = ZF + 0.03, parts = [], n = 20;
    for (let k = 0; k < n; k++) {
      const a0 = 2 * Math.PI * k / n, a1 = 2 * Math.PI * (k + 1) / n, pt = (a, r) => [p + r * Math.cos(a), OC + r * Math.sin(a), z];
      const c = k % 5 === 0 ? PIERRE : k % 2 ? BRIQUE : BRIQUE2;
      parts.push(plat([pt(a0, OR), pt(a1, OR), pt(a1, k % 5 === 0 ? OR2 + 0.12 : OR2), pt(a0, k % 5 === 0 ? OR2 + 0.12 : OR2)], c));
    }
    const rond = (cx, cy, rx, ry, z, c) => plat([...Array(14).keys()].map((k) => [cx + rx * Math.cos(k * Math.PI / 7), cy + ry * Math.sin(k * Math.PI / 7), z]), c);
    return P.merge(...parts, rond(p, OC, OR + 0.02, OR + 0.02, ZF + 0.02, '#3a2420'));
  };
  const lampadaire = (x, z) => P.merge(P.cyl(x, z, 0.18, 0.13, 1.0, 1.5, FONTE, 6), P.cyl(x, z, 0.06, 0.05, 1.5, 3.6, FONTE, 5),
    P.box([x - 0.45, 3.55, z - 0.04], [x + 0.45, 3.62, z + 0.04], FONTE),
    ...[-0.45, 0.45].map((dx) => P.merge(P.box([x + dx - 0.13, 3.1, z - 0.13], [x + dx + 0.13, 3.5, z + 0.13], '#ffe7a0', { e: true }),
      P.cyl(x + dx, z, 0.2, 0.02, 3.5, 3.75, FONTE, 4))));

  // Intrados : berceau de brique sous l'anneau de tête, en pans qui ne se voient que de dessous (le centre
  // d'élimination de chaque pan est pris côté extrados) ; teintes alternées : les rangs de briques de la voûte.
  const intrados = (c) => {
    const verts = [], faces = [];
    for (let k = 0; k < NI; k++) {
      const [xa, ya] = arc(c, k / NI, 0), [xb, yb] = arc(c, (k + 1) / NI, 0), [xo, yo] = arc(c, (k + 0.5) / NI, 2), n = verts.length;
      verts.push([xa, ya, -ZF], [xb, yb, -ZF], [xb, yb, ZF - 0.04], [xa, ya, ZF - 0.04], [xo, yo, 0]);
      faces.push({ i: [n, n + 1, n + 2, n + 3], c: [BRIQUE2, BRIQUE3, BRIQUE][k % 3], ci: n + 4 });
    }
    return { verts, faces };
  };
  // Un tronçon du pont par pile p (la pile et l'arche à sa droite), en calques : maçonnerie (sur laquelle on dessine
  // l'appareil), anneau (voussoirs, clef et bandeau, en saillie sur le parement), détails, tablier, parapets.
  // struct = maçonnerie + anneau.
  const troncon = (p) => {
    const c = p + PER / 2, x1 = p - PW / 2, x2 = x1 + PER;
    // pile jusqu'aux naissances (sans dessus : au-dessus, ce sont les intrados des deux arches), parement plein au-dessus
    const pile = ferme(P.box([x1, WY - 0.3, -ZF], [p + PW / 2, NAISS, ZF], BRIQUE));
    pile.faces = pile.faces.filter((f, k) => k !== 4);
    const massif = [pile, plat([[x1, NAISS, ZF], [p + PW / 2, NAISS, ZF], [p + PW / 2, 0, ZF], [x1, 0, ZF]], BRIQUE), intrados(c)], anneau = [], voussoirs = [];
    // tympan : de l'extrados jusqu'au tablier, face avant seulement (l'arrière n'est jamais vu)
    for (let k = 0; k < NT; k++) {
      const [xa, ya] = arc(c, k / NT, TV + TB), [xb, yb] = arc(c, (k + 1) / NT, TV + TB);
      massif.push(plat([[xa, ya, ZF], [xb, yb, ZF], [xb, 0, ZF], [xa, 0, ZF]], BRIQUE));
    }
    // anneau de tête : voussoirs d'égale largeur, pierre et brique alternées (la pierre plus saillante), clef de pierre
    // haute et saillante qui coupe le bandeau (archivolte de pierre)
    const K = (NV - 1) / 2;
    for (let i = 0; i < NV; i++) {
      const ua = i / NV, ub = (i + 1) / NV, pierre = i % 2 === 1, clef = i === K, c0 = pierre ? PIERRE : BRIQUE2;
      const e = clef ? TV + TB + 0.24 : TV, z1 = ZF + (clef ? 0.24 : pierre ? 0.12 : 0.07);
      anneau.push(ferme(P.prism([arc(c, ua, 0), arc(c, ub, 0), arc(c, ub, e), arc(c, ua, e)], ZF - 0.04, z1, c0)));
      voussoirs.push(c0);
      if (!clef) anneau.push(ferme(P.prism([arc(c, ua, TV), arc(c, ub, TV), arc(c, ub, TV + TB), arc(c, ua, TV + TB)], ZF - 0.04, ZF + 0.17, PIERRE)));
    }
    // corniche (seulement sa saillie : son dessus, derrière le parement, serait peint par-dessus le tympan)
    const detail = [ferme(P.box([x1, CORN, ZF], [x2, 0, ZF + 0.24], PIERRE)), ferme(P.box([x1, CORN - 0.07, ZF], [x2, CORN, ZF + 0.12], PIERRE2)), oculus(p), avantBec(p)];
    const deck = [P.box([x1, -0.05, VOIE.bord], [x2, 0, VOIE.trottoir], '#4d4f55'),
      P.box([x1, 0, VOIE.trottoir], [x2, 0.15, ZF - 0.25], '#d9a58c'), P.box([x1, 0, -ZB + 0.25], [x2, 0.15, VOIE.bord], '#d9a58c')];
    for (let x = x1; x < x2 - 1; x += 3) deck.push(P.box([x, 0.001, VOIE.piste], [x + 1.6, 0.004, VOIE.piste + 0.08], '#f2f2ee')); // bande cyclable
    for (let x = x1 + 1; x < x2 - 2; x += 5.5) deck.push(P.box([x, 0.001, VOIE.axe - 0.06], [x + 3, 0.004, VOIE.axe + 0.06], '#f2f2ee')); // ligne axiale
    const parapet = (sd) => {
      const Z = sd > 0 ? ZF : ZB, z0 = sd * (Z - 0.25), z1 = sd * Z, lo = Math.min(z0, z1), hi = Math.max(z0, z1), parts = [
        ferme(P.box([x1, 0.15, lo], [x2, 0.35, hi], BRIQUE2)), ferme(P.box([x1, 0.85, lo - 0.05], [x2, 1.0, hi + 0.05], PIERRE))];
      for (let x = x1 + 0.3; x < x2; x += 0.65) { // balustres : en volume côté aval, simples plans sur le parapet d'en face
        parts.push(sd > 0 ? ferme(P.box([x - 0.07, 0.35, lo + 0.06], [x + 0.07, 0.85, hi - 0.06], '#ead9bf')) : plat([[x - 0.07, 0.35, hi - 0.06], [x + 0.07, 0.35, hi - 0.06], [x + 0.07, 0.85, hi - 0.06], [x - 0.07, 0.85, hi - 0.06]], '#ead9bf'));
      }
      for (const xl of [p, c]) { // dé de brique à chapeau de pierre sous chaque lampadaire
        parts.push(ferme(P.box([xl - 0.3, 0.15, lo - 0.04], [xl + 0.3, 1.0, hi + 0.04], BRIQUE)), ferme(P.box([xl - 0.36, 1.0, lo - 0.08], [xl + 0.36, 1.08, hi + 0.08], PIERRE)),
          lampadaire(xl, sd * (Z - 0.12)));
      }
      return parts;
    };
    // silhouette du parement aval pour le reflet (faces planes sans recouvrement : un voile net dans l'eau)
    const z = ZF, reflet = [plat([[x1, WY, z], [p + PW / 2, WY, z], [p + PW / 2, 0, z], [x1, 0, z]], BRIQUE), prismeY([[x1, ZF], [p, ZF + AB], [p + PW / 2, ZF]], WY, ABH, BRIQUE2)];
    for (let i = 0; i < 9; i++) {
      const [xa, ya] = arc(c, i / 9, 0), [xb, yb] = arc(c, (i + 1) / 9, 0);
      const [xc, yc] = arc(c, i / 9, TV + TB), [xd, yd] = arc(c, (i + 1) / 9, TV + TB);
      reflet.push(plat([[xa, ya, z], [xb, yb, z], [xd, yd, z], [xc, yc, z]], i % 2 ? PIERRE : BRIQUE2), plat([[xc, yc, z], [xd, yd, z], [xd, 0, z], [xc, 0, z]], BRIQUE));
    }
    const out = { p, voussoirs, massif: P.merge(...massif), anneau: P.merge(...anneau), detail: P.merge(...detail), deck: P.merge(...deck),
      loin: P.merge(...parapet(-1)), pres: P.merge(...parapet(1)), reflet: P.merge(...reflet) };
    out.struct = P.merge(out.massif, out.anneau);
    return out;
  };
  const TRONCONS = SX.TOULOUSE_PONT.piles.slice(0, -1).map(troncon);
  // Reflet du pont dans l'eau : la silhouette retournée autour du niveau de l'eau.
  const miroir = (m) => ({ faces: m.faces, verts: m.verts.map(([x, y, z]) => [x, 2 * WY - y, z]) });
  const REFLETS = TRONCONS.map((tr) => miroir(tr.reflet));

  // Appareillage de briques dessiné en 2D sur une face plane déjà rendue. at(u, v) donne le point 3D ; [u0, u1] × [v0, v1]
  // l'étendue ; trou(v) la demi-largeur de l'ouverture centrée en uc ; pierre(v) les assises de pierre (non dessinées).
  // Les briques sont décalées d'une demi-longueur d'une assise à l'autre ; quelques-unes plus sombres, plus claires ou rosées.
  const HA = 0.25, LB = 0.62;
  const TEINTES = ['rgba(100,26,16,0.26)', 'rgba(250,190,150,0.24)', 'rgba(160,50,60,0.2)', 'rgba(205,80,50,0.26)'];
  SX.toulouseAppareil = (g, cam, f, fogFar) => {
    const um = (f.u0 + f.u1) / 2, vm = (f.v0 + f.v1) / 2, a = P.project(f.at(um, vm), cam), b = a && P.project(f.at(um, vm + HA), cam);
    if (!b) return 0;
    const hpx = Math.hypot(b[0] - a[0], b[1] - a[1]); // hauteur d'une assise à l'écran
    if (hpx < 0.5) return 0;
    const pr = (u, v) => P.project(f.at(u, v), cam), lines = [], quads = TEINTES.map(() => []);
    for (let r = Math.floor(f.v0 / HA); r * HA < f.v1 - 1e-6; r++) {
      const v = Math.max(f.v0, r * HA), vt = Math.min(f.v1, (r + 1) * HA);
      if (f.pierre && f.pierre((v + vt) / 2)) continue;
      const w = f.trou ? f.trou(vt) : 0; // ouverture prise au haut de l'assise : le reste est recouvert par les voussoirs
      const segs = w > 0 ? [[f.u0, Math.min(f.u1, f.uc - w)], [Math.max(f.u0, f.uc + w), f.u1]] : [[f.u0, f.u1]];
      for (const [ua, ub] of segs) {
        if (ub - ua < 0.05) continue;
        lines.push([pr(ua, v), pr(ub, v)]);
        if (hpx < 1.1) continue; // de loin, les assises seules
        const off = (r & 1) * LB / 2;
        for (let k = Math.floor((ua - off) / LB); ; k++) {
          const xa = off + k * LB, xb = xa + LB;
          if (xa >= ub) break;
          if (xa > ua) lines.push([pr(xa, v), pr(xa, vt)]);
          const h = SX.hash(r * 31.7 + k * 7.31 + (f.seed || 0)), q = h < 0.15 ? 0 : h > 0.86 ? 1 : h > 0.5 && h < 0.57 ? 2 : h > 0.3 && h < 0.37 ? 3 : -1;
          if (q >= 0) quads[q].push([pr(Math.max(ua, xa), v), pr(Math.min(ub, xb), v), pr(Math.min(ub, xb), vt), pr(Math.max(ua, xa), vt)]);
        }
      }
    }
    const al = fogFar ? Math.max(0, 1 - a[2] / fogFar) : 1, ga = g.globalAlpha;
    g.globalAlpha = ga * al;
    quads.forEach((qs, k) => {
      g.fillStyle = TEINTES[k]; g.beginPath();
      for (const q of qs) if (q.every(Boolean)) { g.moveTo(q[0][0], q[0][1]); for (let j = 1; j < 4; j++) g.lineTo(q[j][0], q[j][1]); g.closePath(); }
      g.fill();
    });
    g.strokeStyle = 'rgba(246,226,200,0.6)'; g.lineWidth = Math.min(0.5, Math.max(0.22, hpx * 0.13)); g.beginPath();
    for (const [p0, p1] of lines) if (p0 && p1) { g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); }
    g.stroke();
    g.globalAlpha = ga;
    return lines.length;
  };
  // Faces appareillées d'un tronçon : le parement aval (pile et tympans), les deux pans de l'avant-bec.
  const parement = (tr) => ({ at: (u, v) => [u, v, ZF], u0: tr.p - PW / 2, u1: tr.p - PW / 2 + PER, v0: WY, v1: DENT, uc: tr.p + PER / 2, trou: ouverture, seed: tr.p });
  const pansBec = (p) => [[[p - PW / 2, ZF], [p, ZF + AB]], [[p, ZF + AB], [p + PW / 2, ZF]]].map(([A, B]) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    return { at: (u, v) => [A[0] + (B[0] - A[0]) * u / L, v, A[1] + (B[1] - A[1]) * u / L], u0: 0, u1: L, v0: WY, v1: ABH, pierre: pierreBec, seed: p + 3,
      n: [B[1] - A[1], 0, -(B[0] - A[0])], o: [A[0], 0, A[1]] }; // normale extérieure (vers l'aval)
  });
  // Denticules de pierre sous la corniche.
  const denticules = (g, cam, p) => {
    g.fillStyle = 'rgba(238,222,196,0.95)'; g.beginPath();
    for (let x = p - PW / 2 + 0.15; x < p - PW / 2 + PER - 0.2; x += 0.5) {
      const q = [[x, DENT + 0.02], [x + 0.26, DENT + 0.02], [x + 0.26, CORN - 0.06], [x, CORN - 0.06]].map(([u, v]) => P.project([u, v, ZF + 0.01], cam));
      if (q.every(Boolean)) { g.moveTo(q[0][0], q[0][1]); q.slice(1).forEach((k) => g.lineTo(k[0], k[1])); g.closePath(); }
    }
    g.fill();
  };

  // Quais de brique au bout du pont, dallés, chaperonnés de pierre ; leurs murs le long du fleuve sont appareillés.
  const QX = [-3 * PER - PW / 2, 3 * PER - PW / 2];
  const QUAIS = P.merge(...[-1, 1].map((sd) => {
    const X = QX[sd > 0 ? 1 : 0], [xa, xb] = sd > 0 ? [X, 140] : [-140, X];
    return P.merge(ferme(P.box([xa, WY - 0.3, -90], [xb, -0.25, 8], BRIQUE2)), P.box([xa, -0.25, -90], [xb, 0, 8], '#cbb391'),
      P.box([X - 0.25, -0.25, -90], [X + 0.25, 0.35, 8], PIERRE));
  }));
  const MURS_QUAIS = [];
  for (const [k, X] of QX.entries()) for (let z = -54; z < 8; z += 6) {
    if (z + 6 > -ZF && z < ZF) continue; // derrière le pont
    MURS_QUAIS.push({ at: (u, v) => [X, v, u], u0: z, u1: z + 6, v0: WY, v1: -0.25, seed: k * 50 + z, X, sd: k ? -1 : 1 });
  }
  // Rive du fond, là où le fleuve tourne : façades de brique rose à bandeaux et fenêtres de pierre, toits de tuiles, et
  // un dôme vert-de-gris sur son tambour à pilastres, avec sa lanterne.
  const RIVE = (() => {
    const parts = [P.box([-160, WY - 0.3, -98], [160, 0.6, -90], BRIQUE2), P.box([-160, 0.6, -92], [160, 1.1, -90], PIERRE2)];
    const roses = ['#d98466', '#cf7258', '#e0937a', '#c96a50'];
    for (let i = 0; i < 26; i++) {
      const x = -130 + i * 10, w = 8 + SX.hash(i * 1.7) * 2, h = 6 + SX.hash(i * 3.1) * 5, c = roses[i % 4];
      parts.push(P.box([x, 0.6, -104], [x + w, 0.6 + h, -98], c), P.prism([[x, 0.6 + h], [x + w, 0.6 + h], [x + w / 2, 2.4 + h]], -104, -98, '#a2523d'),
        P.box([x, h - 0.4, -97.95], [x + w, h - 0.1, -97.85], PIERRE));
      for (let e = 0; e < 2; e++) for (let k = 0; k < 3; k++) {
        const y = 2.2 + e * 3;
        if (y + 1.6 < h) parts.push(P.box([x + 1 + k * 2.6, y, -97.95], [x + 2.2 + k * 2.6, y + 1.6, -97.9], e ? '#f3dcc4' : '#5b3a33'));
      }
    }
    parts.push(P.cyl(-28, -94, 6.4, 6.4, 0.6, 9, PIERRE2, 12), P.cyl(-28, -94, 6, 6, 9, 12, '#d8b998', 12), P.sphere([-28, 12, -94], 5.6, '#6f9a86', 12),
      P.cyl(-28, -94, 1.1, 0.9, 17, 19.5, PIERRE, 8), P.cyl(-28, -94, 0.2, 0.05, 19.5, 21.5, '#4f6f62', 5));
    for (let k = 0; k < 8; k++) { const a = Math.PI * (0.9 + k * 0.17); parts.push(P.box([-28 + 6.5 * Math.cos(a) - 0.35, 0.6, -94 + 6.5 * Math.sin(a) - 0.35], [-28 + 6.5 * Math.cos(a) + 0.35, 9.4, -94 + 6.5 * Math.sin(a) + 0.35], PIERRE)); }
    return P.merge(...parts);
  })();
  const EAU = P.box([-70, WY - 0.2, -92], [70, WY, 9], '#4f86a0');
  const PENICHE = P.merge(ferme(P.box([-1, WY - 0.4, -4], [1, WY + 0.6, 4], '#7a2a24')), ferme(P.box([-0.8, WY + 0.6, -2.5], [0.8, WY + 1.7, 1.5], '#f2efe6')),
    ferme(P.box([-0.8, WY + 0.6, 1.8], [0.8, WY + 1.1, 3.6], '#2a3a4a')), P.box([-0.6, WY + 1.25, -2.45], [0.6, WY + 1.5, 1.45], '#5a8fb0'));
  const aviron = (t) => {
    const parts = [ferme(P.box([-0.15, WY, -3], [0.15, WY + 0.2, 3], '#f2efe6'))], rame = Math.sin(t * 5) * 0.5;
    for (let k = 0; k < 4; k++) {
      const z = -1.8 + k * 1.2;
      parts.push(ferme(P.box([-0.12, WY + 0.2, z - 0.12], [0.12, WY + 0.7, z + 0.12], '#d94a3a')), P.sphere([0, WY + 0.85, z], 0.13, '#e8b48f', 5),
        P.transform(P.box([-1.6, -0.02, -0.03], [1.6, 0.02, 0.03], '#f4f2ec'), { ry: rame, t: [0, WY + 0.35, z] }));
    }
    return P.merge(...parts);
  };

  SX.toulouseX = (t) => X0 + t * SPEED;
  // Plan large sur tout le pont, puis travelling avant vers Sixtine.
  SX.toulouseCamera = (t) => { const x0 = SX.toulouseX(t), k = Math.min(1, t / 7) ** 1.5; return P.camera([x0 - 3, 6 - 2.5 * k, 34 - 16 * k], [x0 + 1, -2.5 + 1.2 * k, 0], 58); };
  SX.toulouseTroncons = () => TRONCONS;
  SX.toulouseFaces = { parement, pansBec, murs: MURS_QUAIS, couleurs: { BRIQUE, BRIQUE2, BRIQUE3, PIERRE, PIERRE2 } };
  // Berlinette bleue qui double Sixtine prudemment, dans le même sens, à 25 km/h : clignotant gauche, large écart
  // (centre à 2,2 m du bord de la piste, soit plus de 1,5 m entre le rétroviseur et Sixtine), sans quitter sa voie
  // (à droite de la ligne axiale), puis clignotant droit et rabattement quand elle est à plus de 5 m devant le vélo.
  const AV = 7, AD0 = -13, AZN = -1.2, AZP = -2.2; // vitesse, avance initiale sur Sixtine, centre en roulant, en doublant
  const lisse = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  SX.toulouseAlpine = (t) => {
    const x = SX.toulouseX(t) + AD0 + (AV - SPEED) * t, z = AZN + (AZP - AZN) * (lisse((t - 0.9) / 1.1) - lisse((t - 5.5) / 1.1));
    const blink = t < 2.0 ? 'L' : t > 5.0 && t < 6.8 ? 'R' : null;
    return { x, z, v: AV, blink, blinkOn: !!blink && (t * 1.5) % 1 < 0.55, wheel: x / 0.32 };
  };
  const alpine = (g, t, cam) => {
    const a = SX.toulouseAlpine(t), d = Math.hypot(cam.pos[0] - a.x, cam.pos[1], cam.pos[2] - a.z);
    const car = M.alpine({ lod: d < 14 ? 0 : d < 45 ? 1 : 2, wheel: a.wheel, blink: a.blink, blinkOn: a.blinkOn, shadow: [0.25, 0.3] });
    for (const L of car.layers) {
      g.globalAlpha = L.alpha;
      P.render(g, [P.transform(L.m, { ry: Math.PI / 2, t: [a.x, 0, a.z] })], cam, LIGHT);
    }
    g.globalAlpha = 1;
  };

  SX.defineScene({
    id: 'toulouse', order: 10, duration: 7,
    draw(g, t, api) {
      const x0 = SX.toulouseX(t), cam = SX.toulouseCamera(t);
      // ciel du soir, soleil
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, 90) : null;
      if (sky) { sky.addColorStop(0, '#e49a76'); sky.addColorStop(1, '#fcdcb8'); g.fillStyle = sky; } else g.fillStyle = '#f6c8a2';
      g.fillRect(0, 0, SX.W, SX.H);
      const sun = [262, 18];
      g.fillStyle = 'rgba(255,242,208,0.35)'; g.beginPath(); g.arc(sun[0], sun[1], 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff2d0'; g.beginPath(); g.arc(sun[0], sun[1], 8, 0, Math.PI * 2); g.fill();
      // la rive du fond, la Garonne, les quais et les reflets
      const horizon = P.project([x0, WY, -91], cam);
      if (horizon) { g.fillStyle = '#4f86a0'; g.fillRect(0, horizon[1], SX.W, SX.H - horizon[1]); } // eau jusqu'au bas du cadre
      P.render(g, [RIVE], cam, { ...LIGHT, fogFar: 270 }); // brume plus légère : les façades roses restent lisibles
      P.render(g, [EAU, QUAIS], cam, { light: LIGHT.light, ambient: LIGHT.ambient }); // sans brouillard : la grande face d'eau serait toute teintée
      for (const f of MURS_QUAIS) if ((cam.pos[0] - f.X) * f.sd > 0) SX.toulouseAppareil(g, cam, f, LIGHT.fogFar);
      g.globalAlpha = 0.34; P.render(g, REFLETS, cam, { light: LIGHT.light, ambient: 0.45 }); g.globalAlpha = 1;
      for (let i = 0; i < 90; i++) {
        const q = P.project([x0 - 30 + ((SX.hash(i) * 60 + t * 0.6) % 60), WY + 0.01, 8 - SX.hash(i + 5) * 95], cam);
        if (q) { g.fillStyle = i % 3 ? 'rgba(170,210,228,0.65)' : 'rgba(40,80,110,0.5)'; g.fillRect(q[0], q[1], 2 + 5 / Math.max(1, q[2] / 12), 0.7); }
      }
      if (horizon) for (let k = 0; k < 18; k++) { const y = horizon[1] + 1 + k * 1.3, w = 3 + k * 0.6 + 2 * Math.sin(t * 6 + k); if (SX.hash(k + Math.floor(t * 8)) > 0.3) { g.fillStyle = 'rgba(255,236,190,0.7)'; g.fillRect(sun[0] - w / 2 + Math.sin(k * 1.7 + t * 3) * 3, y, w, 0.7); } }
      P.render(g, [P.transform(aviron(t), { t: [22 - t * 1.4, 0, -52] })], cam, LIGHT);
      // le pont, calque par calque (le tri du peintre ne vaut qu'à l'intérieur d'un appel) : maçonnerie, appareil de
      // briques dessiné dessus, voussoirs et détails, appareil des avant-becs
      const vus = TRONCONS.filter((tr) => { const q = [tr.p - PW / 2, tr.p - PW / 2 + PER].map((x) => P.project([x, -3, ZF], cam)); return q.every(Boolean) && q[1][0] > -10 && q[0][0] < SX.W + 10; });
      P.render(g, TRONCONS.map((tr) => tr.massif), cam, LIGHT);
      for (const tr of vus) { SX.toulouseAppareil(g, cam, parement(tr), LIGHT.fogFar); denticules(g, cam, tr.p); }
      P.render(g, [...TRONCONS.map((tr) => tr.anneau), ...TRONCONS.map((tr) => tr.detail)], cam, LIGHT);
      for (const tr of vus) { // le jour au fond de l'oculus, qui traverse le tympan
        const q = [...Array(12).keys()].map((k) => P.project([tr.p + 0.1 + 0.48 * Math.cos(k * Math.PI / 6), OC - 0.22 + 0.55 * Math.sin(k * Math.PI / 6), ZF + 0.03], cam));
        if (q.every(Boolean)) { g.fillStyle = 'rgba(150,186,196,0.85)'; g.beginPath(); g.moveTo(q[0][0], q[0][1]); q.slice(1).forEach((k) => g.lineTo(k[0], k[1])); g.closePath(); g.fill(); }
      }
      for (const tr of vus) for (const f of pansBec(tr.p)) {
        const d = [cam.pos[0] - f.o[0], 0, cam.pos[2] - f.o[2]];
        if (d[0] * f.n[0] + d[2] * f.n[2] > 0) SX.toulouseAppareil(g, cam, f, LIGHT.fogFar);
      }
      P.render(g, [P.transform(PENICHE, { t: [-PER / 2, 0, 6.8 + t * 0.7] })], cam, LIGHT);
      P.render(g, TRONCONS.map((tr) => tr.deck), cam, LIGHT);
      P.render(g, TRONCONS.map((tr) => tr.loin), cam, LIGHT);
      alpine(g, t, cam);
      // Sixtine à vélo sur la bande cyclable, les chattes dans le panier
      const ride = (m) => P.transform(m, { ry: Math.PI / 2, t: [x0, 0, 0.9] });
      P.render(g, [ride(M.bike(t * SPEED / 0.34)), ride(P.transform(M.sixtine({ outfit: 'chemise', pedal: t * 9, conf: 1 }), { t: [0, 0.05, -0.18] })),
        ride(P.transform(M.cat('bridget', { tail: t * 3 }), { s: 0.7, t: [-0.07, 0.84, 0.55] })), ride(P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { s: 0.7, t: [0.08, 0.84, 0.62] }))],
      cam, LIGHT);
      P.render(g, TRONCONS.map((tr) => tr.pres), cam, LIGHT);
      // lumière du soir : voile chaud
      g.fillStyle = 'rgba(255,170,90,0.07)'; g.fillRect(0, 0, SX.W, SX.H);
      cue(api, 'bell', t, 0.6);
      SX.caption(g, SX.copy.velo, t, { delay: 0.4, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
