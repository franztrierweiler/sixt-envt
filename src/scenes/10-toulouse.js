// Plan 10 — La Garonne à vélo (7 s) : Sixtine traverse le fleuve sur un pont de briques, les deux chattes dans le
// panier. Vue en trois-quarts depuis l'aval, au-dessus du parapet : arches en anse de panier cerclées de pierre,
// oculi au-dessus des piles, avant-becs à chapeau, corniche, trottoirs, balustres, lampadaires allumés ; sous le pont
// la Garonne et ses reflets, une péniche qui sort d'une arche, un bateau d'aviron au loin ; au fond, la rive de brique
// rose et un dôme vert-de-gris, le soleil du soir qui scintille sur l'eau.
(function (SX) {
  const P = SX.P3, M = SX.M, SPEED = 3.2, X0 = -11;
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const LIGHT = { light: [-0.5, 0.7, 0.6], ambient: 0.58, fog: '#f2c9a8', fogFar: 160 };
  const BRIQUE = '#c0644a', BRIQUE2 = '#b55a42', PIERRE = '#e6d2b4', FONTE = '#2a3530';
  const WY = -7.5, PER = 17, PW = 3, ZF = 2.6; // niveau de l'eau, pas des piles, largeur d'une pile, demi-largeur du pont
  const NAISS = -5.6, CLEF = -1.6, DEMI = (PER - PW) / 2; // arche : naissance, clef, demi-ouverture
  SX.TOULOUSE_PONT = { WY, PER, PW, ZF, CLEF, piles: [-3, -2, -1, 0, 1, 2, 3].map((k) => k * PER) };

  // Volume fermé (pour l'élimination des faces cachées) : ajoute le centre des sommets comme centre de chaque face.
  const ferme = (m) => {
    const c = [0, 1, 2].map((k) => m.verts.reduce((s, v) => s + v[k], 0) / m.verts.length);
    m.verts.push(c); m.faces.forEach((f) => { f.ci = m.verts.length - 1; }); return m;
  };
  const tranche = (xa, ya, xb, yb, top, c) => ferme(P.prism([[xa, ya], [xb, yb], [xb, top], [xa, top]], -ZF, ZF, c));
  const disque = (x, y, z, r, c) => P.transform(P.cyl(0, 0, r, r, -0.03, 0.03, c, 12), { rx: Math.PI / 2, t: [x, y, z] });
  // Prisme vertical à base triangulaire (avant-bec) et son chapeau pyramidal.
  const avantBec = (p, sd) => {
    const z1 = sd * ZF, z2 = sd * (ZF + 1.6), b = [[p - PW / 2, z1], [p + PW / 2, z1], [p, z2]];
    const bas = WY - 0.3, haut = -4.6, verts = [...b.map(([x, z]) => [x, bas, z]), ...b.map(([x, z]) => [x, haut, z]), [p, -3.8, z1]];
    const pierre = '#d9c3a3';
    return ferme({ verts, faces: [{ i: [0, 1, 4, 3], c: BRIQUE2 }, { i: [1, 2, 5, 4], c: BRIQUE2 }, { i: [2, 0, 3, 5], c: BRIQUE2 }, { i: [0, 2, 1], c: BRIQUE2 },
      { i: [3, 4, 6], c: pierre }, { i: [4, 5, 6], c: pierre }, { i: [5, 3, 6], c: pierre }] });
  };
  const lampadaire = (x, z) => P.merge(P.cyl(x, z, 0.16, 0.12, 1.0, 1.5, FONTE, 6), P.cyl(x, z, 0.06, 0.05, 1.5, 3.6, FONTE, 5),
    P.box([x - 0.45, 3.55, z - 0.04], [x + 0.45, 3.62, z + 0.04], FONTE),
    ...[-0.45, 0.45].map((dx) => P.merge(P.box([x + dx - 0.13, 3.1, z - 0.13], [x + dx + 0.13, 3.5, z + 0.13], '#ffe7a0', { e: true }),
      P.cyl(x + dx, z, 0.2, 0.02, 3.5, 3.75, FONTE, 4))));

  // Un tronçon du pont par pile p (la pile et l'arche à sa droite), en calques : structure, détails, tablier, parapets.
  const troncon = (p) => {
    const struct = [ferme(P.box([p - PW / 2, WY - 0.3, -ZF], [p + PW / 2, 0, ZF], BRIQUE))];
    const a = p + PW / 2, c = p + PER / 2, n = 8;
    const yArc = (x) => NAISS + (CLEF - NAISS) * Math.sqrt(Math.max(0, 1 - ((x - c) / DEMI) ** 2));
    for (let i = 0; i < n; i++) {
      const xa = a + 2 * DEMI * i / n, xb = a + 2 * DEMI * (i + 1) / n, ya = yArc(xa), yb = yArc(xb);
      struct.push(tranche(xa, ya, xb, yb, Math.min(ya, yb) + 0.55, i % 2 ? PIERRE : '#d9c3a3'), // claveaux de pierre
        tranche(xa, Math.min(ya, yb) + 0.55, xb, Math.min(ya, yb) + 0.55, 0, i % 3 ? BRIQUE : BRIQUE2));
    }
    const detail = [ferme(P.box([p - PW / 2, -1.35, -ZF - 0.2], [p + PER - PW / 2, -0.95, ZF + 0.2], PIERRE)), // corniche
      disque(p, -2.5, ZF + 0.02, 0.95, PIERRE), disque(p, -2.5, ZF + 0.05, 0.75, '#3a2420'), avantBec(p, 1)]; // oculus, avant-bec
    const L = PER, x1 = p - PW / 2, x2 = x1 + L, deck = [P.box([x1, -0.05, -1.8], [x2, 0, 1.8], '#4d4f55'),
      P.box([x1, 0, 1.8], [x2, 0.15, ZF - 0.25], '#d9a58c'), P.box([x1, 0, -ZF + 0.25], [x2, 0.15, -1.8], '#d9a58c')];
    for (let x = x1; x < x2 - 1; x += 3) deck.push(P.box([x, 0.001, 0.25], [x + 1.6, 0.004, 0.33], '#f2f2ee')); // bande cyclable
    const parapet = (sd) => {
      const z0 = sd * (ZF - 0.25), z1 = sd * ZF, lo = Math.min(z0, z1), hi = Math.max(z0, z1), parts = [
        ferme(P.box([x1, 0.15, lo], [x2, 0.35, hi], PIERRE)), ferme(P.box([x1, 0.85, lo - 0.04], [x2, 1.0, hi + 0.04], PIERRE))];
      for (let x = x1 + 0.3; x < x2; x += 0.65) parts.push(ferme(P.box([x - 0.07, 0.35, lo + 0.06], [x + 0.07, 0.85, hi - 0.06], '#ead9bf')));
      for (const xl of [p, p + PER / 2]) parts.push(lampadaire(xl, sd * (ZF - 0.12)));
      return parts;
    };
    return { struct: P.merge(...struct), detail: P.merge(...detail), deck: P.merge(...deck), loin: P.merge(...parapet(-1)), pres: P.merge(...parapet(1)) };
  };
  const TRONCONS = SX.TOULOUSE_PONT.piles.slice(0, -1).map(troncon);
  // Reflet du pont dans l'eau : la structure retournée autour du niveau de l'eau.
  const miroir = (m) => ({ faces: m.faces, verts: m.verts.map(([x, y, z]) => [x, 2 * WY - y, z]) });
  const REFLETS = TRONCONS.map((tr) => miroir(tr.struct));
  // Culées : les deux quais de brique, au bout du pont.
  const QUAIS = P.merge(...[-1, 1].map((sd) => ferme(P.box([sd > 0 ? 3 * PER + PW / 2 : -140, WY - 0.3, -90], [sd > 0 ? 140 : -3 * PER - PW / 2, 0, 8], BRIQUE2))));
  // Rive du fond, là où le fleuve tourne : façades de brique rose, toits de tuiles, et un dôme vert-de-gris.
  const RIVE = (() => {
    const parts = [P.box([-160, WY - 0.3, -98], [160, 0.6, -90], BRIQUE2)];
    for (let i = 0; i < 26; i++) {
      const x = -130 + i * 10, w = 8 + SX.hash(i * 1.7) * 2, h = 6 + SX.hash(i * 3.1) * 5, c = i % 2 ? '#d07a5e' : '#c56d53';
      parts.push(P.box([x, 0.6, -104], [x + w, 0.6 + h, -98], c), P.prism([[x, 0.6 + h], [x + w, 0.6 + h], [x + w / 2, 2.4 + h]], -104, -98, '#a2523d'));
      for (let k = 0; k < 3; k++) parts.push(P.box([x + 1 + k * 2.6, 2.4, -97.95], [x + 2.2 + k * 2.6, 3.8, -97.9], '#f3dcc4'));
    }
    parts.push(P.cyl(-28, -94, 6, 6, 0.6, 12, '#d8b998', 12), P.sphere([-28, 12, -94], 5.6, '#6f9a86', 12), P.cyl(-28, -94, 1, 0.8, 17, 20, '#e6d2b4', 8));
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

  SX.defineScene({
    id: 'toulouse', order: 10, duration: 7,
    draw(g, t, api) {
      const x0 = SX.toulouseX(t), cam = SX.toulouseCamera(t);
      // ciel du soir, soleil
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, 90) : null;
      if (sky) { sky.addColorStop(0, '#e9a57e'); sky.addColorStop(1, '#fcdcb8'); g.fillStyle = sky; } else g.fillStyle = '#f6c8a2';
      g.fillRect(0, 0, SX.W, SX.H);
      const sun = [262, 18];
      g.fillStyle = 'rgba(255,242,208,0.35)'; g.beginPath(); g.arc(sun[0], sun[1], 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff2d0'; g.beginPath(); g.arc(sun[0], sun[1], 8, 0, Math.PI * 2); g.fill();
      // la rive du fond, la Garonne et ses reflets
      const horizon = P.project([x0, WY, -91], cam);
      if (horizon) { g.fillStyle = '#4f86a0'; g.fillRect(0, horizon[1], SX.W, SX.H - horizon[1]); } // eau jusqu'au bas du cadre
      P.render(g, [RIVE], cam, LIGHT);
      P.render(g, [EAU, QUAIS], cam, { light: LIGHT.light, ambient: LIGHT.ambient }); // sans brouillard : la grande face d'eau serait toute teintée
      g.globalAlpha = 0.32; P.render(g, REFLETS, cam, { light: LIGHT.light, ambient: 0.4 }); g.globalAlpha = 1;
      for (let i = 0; i < 90; i++) {
        const q = P.project([x0 - 30 + ((SX.hash(i) * 60 + t * 0.6) % 60), WY + 0.01, 8 - SX.hash(i + 5) * 95], cam);
        if (q) { g.fillStyle = i % 3 ? 'rgba(170,210,228,0.65)' : 'rgba(40,80,110,0.5)'; g.fillRect(q[0], q[1], 2 + 5 / Math.max(1, q[2] / 12), 0.7); }
      }
      if (horizon) for (let k = 0; k < 18; k++) { const y = horizon[1] + 1 + k * 1.3, w = 3 + k * 0.6 + 2 * Math.sin(t * 6 + k); if (SX.hash(k + Math.floor(t * 8)) > 0.3) { g.fillStyle = 'rgba(255,236,190,0.7)'; g.fillRect(sun[0] - w / 2 + Math.sin(k * 1.7 + t * 3) * 3, y, w, 0.7); } }
      P.render(g, [P.transform(aviron(t), { t: [22 - t * 1.4, 0, -52] })], cam, LIGHT);
      // le pont, calque par calque (le tri du peintre ne vaut qu'à l'intérieur d'un appel)
      P.render(g, TRONCONS.map((tr) => tr.struct), cam, LIGHT);
      P.render(g, TRONCONS.map((tr) => tr.detail), cam, LIGHT);
      P.render(g, [P.transform(PENICHE, { t: [-PER / 2, 0, 6.8 + t * 0.7] })], cam, LIGHT);
      P.render(g, TRONCONS.map((tr) => tr.deck), cam, LIGHT);
      P.render(g, TRONCONS.map((tr) => tr.loin), cam, LIGHT);
      // Sixtine à vélo sur la bande cyclable, les chattes dans le panier
      const ride = (m) => P.transform(m, { ry: Math.PI / 2, t: [x0, 0, 0.9] });
      P.render(g, [ride(M.bike(t * SPEED / 0.34)), ride(P.transform(M.sixtine({ outfit: 'chemise', pedal: t * 9, conf: 1 }), { t: [0, 0.05, -0.18] })),
        ride(P.transform(M.cat('bridget', { tail: t * 3 }), { s: 0.7, t: [-0.07, 0.84, 0.55] })), ride(P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { s: 0.7, t: [0.08, 0.84, 0.62] }))],
      cam, LIGHT);
      P.render(g, TRONCONS.map((tr) => tr.pres), cam, LIGHT);
      cue(api, 'bell', t, 0.6);
      SX.caption(g, SX.copy.velo, t, { delay: 0.4, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
