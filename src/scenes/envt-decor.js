// Décor 3D de l'ENVT, campus du chemin des Capelles (années 1960) : longues barres d'enseignement en brique rose et béton,
// fenêtres en bandeaux, toits-terrasses ; avant-corps d'entrée à brise-soleil, auvent et perron ; ailes, amphithéâtre,
// cliniques blanches, résidence, bâtiments d'élevage à toits de tuiles et pré clôturé avec vaches, moutons et chevaux ;
// allées, parvis, parking à vélos, pelouses tondues, pins parasols, platanes, cyprès, haies et massifs fleuris.
// Soleil de Toulouse en fin d'après-midi : ciel bleu profond, ombres portées peintes en 2D sur le sol, brume de chaleur
// au loin, lumière dorée. SX.envtDecor(g, cam, t, o) dessine tout, du lointain au proche, en calques successifs.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const SOLEIL = nrm([-0.5, 0.55, 0.67]); // vers le soleil : de gauche et de face, assez bas
  const LUM = { light: SOLEIL, ambient: 0.36, fog: '#f0dcb8', fogFar: 430 };
  const OMB = [-SOLEIL[0] / SOLEIL[1], -SOLEIL[2] / SOLEIL[1]]; // décalage au sol de l'ombre d'un point à 1 m de haut
  SX.ENVT_SOLEIL = SOLEIL; SX.ENVT_LUMIERE = LUM;
  const hs = (k) => SX.hash(k);

  const C = {
    brick: '#cf7354', brick2: '#b1543d', brickD: '#9c4a36', beton: '#e6ddcb', band: '#f2efe6', frame: '#8e9296', roof: '#aaa498',
    tile: '#a8452e', tileD: '#93391f', white: '#efebe2', ochre: '#d89a62', stone: '#e8dcc2',
    glass: ['#2f4a63', '#3e6385', '#6f9cc6', '#a9cfe9', '#2f4a63', '#4a7398'], glint: '#ffe6ab', store: ['#e2863a', '#ead4a0', '#d65a3a', '#e2863a'],
    grass: '#8db552', grass2: '#83ab4a', pre: '#bdb660', pre2: '#b2ac56', gravel: '#e6d4aa', parvis: '#e0d6c4', asph: '#77736c', line: '#f4f1e8',
    pin: '#406f37', pin2: '#55873f', trunk: '#7a4b33', plat: '#6ea544', plat2: '#5e943b', bark: '#bfae88', haie: '#4f8138', cypres: '#36612f',
  };

  // --- petites briques géométriques ---
  // Quadrilatère (ou polygone) ; inn : point intérieur du volume auquel il est plaqué, pour ne le dessiner que de face.
  function quad(pts, c, inn) {
    const verts = pts.slice(), f = { i: pts.map((_, k) => k), c };
    if (inn) { verts.push(inn); f.ci = pts.length; }
    return { verts, faces: [f] };
  }
  function boxc(a, b, side, top) { const m = P.box(a, b, side); if (top) m.faces[4] = { ...m.faces[4], c: top }; return m; }
  const merge = (list) => P.merge(...list.filter((m) => m && m.faces.length));
  const flat = (x0, z0, x1, z1, c, y = 0) => quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], c);
  // Dalle de sol découpée en carreaux de step m : une face dont un sommet passe derrière la caméra saute en entier.
  function dalle(x0, z0, x1, z1, c, step = 6, y = 0) {
    const out = [], nx = Math.max(1, Math.ceil((x1 - x0) / step)), nz = Math.max(1, Math.ceil((z1 - z0) / step));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      out.push(flat(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz, x0 + (x1 - x0) * (i + 1) / nx, z0 + (z1 - z0) * (j + 1) / nz, typeof c === 'function' ? c(i, j) : c, y));
    }
    return merge(out);
  }

  // --- façades : bandeaux de fenêtres sur un mur (origine a, tangente u, normale extérieure n, longueur len) ---
  // Rendu en morceaux de 12 m au plus (hors champ, un morceau est écarté entier) ; chacun a une version proche
  // (vitres une à une, reflets, stores, trame de béton) et une version lointaine (une bande vitrée par étage).
  function facade(o) {
    const { a, u, n, len, floors, fh = 3.4, y0 = 0.5, seed = 0 } = o, col = o.col || {}, out = [];
    const W = (s, y, off) => [a[0] + u[0] * s + n[0] * off, y, a[1] + u[1] * s + n[1] * off];
    const wq = (s0, s1, ya, yb, off, c) => quad([W(s0, ya, off), W(s1, ya, off), W(s1, yb, off), W(s0, yb, off)], c, W((s0 + s1) / 2, (ya + yb) / 2, -1));
    const nCh = Math.max(1, Math.ceil(len / 12)), pitch = o.pitch || 1.6, kind = o.kind || 'bandeau';
    for (let ch = 0; ch < nCh; ch++) {
      const s0 = len * ch / nCh, s1 = len * (ch + 1) / nCh, near = [], far = [];
      for (let f = 0; f < floors; f++) {
        const yb = y0 + f * fh;
        if (f > 0) { const b = wq(s0, s1, yb - 0.22, yb + 0.08, 0.04, col.band || C.band); near.push(b); far.push(b); } // nez de dalle
        if (kind === 'bandeau') {
          near.push(wq(s0, s1, yb + 0.95, yb + 2.75, 0.04, col.frame || C.frame));
          far.push(wq(s0, s1, yb + 0.95, yb + 2.75, 0.04, col.farGlass || '#56718b'));
          const np = Math.max(1, Math.round((s1 - s0) / pitch)), w = (s1 - s0) / np;
          for (let p = 0; p < np; p++) {
            const s = s0 + p * w, r = hs(seed * 13.7 + ch * 5.1 + f * 31.3 + p * 1.7), gl = r > 0.93 ? C.glint : C.glass[Math.floor(hs(r * 91 + f) * C.glass.length)];
            near.push(wq(s + 0.07, s + w - 0.07, yb + 1.03, yb + 2.67, 0.06, f === floors - 1 && r < 0.5 ? C.glass[2 + (p % 2)] : gl)); // reflets du ciel en haut
            if (r > 0.62 && r < 0.93) near.push(wq(s + 0.07, s + w - 0.07, yb + 2.67 - (0.4 + hs(r * 7) * 0.9), yb + 2.67, 0.075, (col.store || C.store)[Math.floor(hs(r * 3) * 4)]));
          }
        } else { // fenêtres séparées (résidence, granges) : encadrement et vitre
          const np = Math.max(1, Math.floor((s1 - s0) / pitch));
          for (let p = 0; p < np; p++) {
            const s = s0 + (p + 0.5) * (s1 - s0) / np, r = hs(seed * 7.1 + ch * 3.3 + f * 11.9 + p * 2.3);
            near.push(wq(s - 0.62, s + 0.62, yb + 0.8, yb + 2.5, 0.04, col.frame || C.band), wq(s - 0.5, s + 0.5, yb + 0.9, yb + 2.4, 0.06, r > 0.85 ? C.glint : C.glass[Math.floor(r * 4)]));
            if (o.volets) near.push(wq(s - 1.05, s - 0.66, yb + 0.9, yb + 2.4, 0.05, o.volets), wq(s + 0.66, s + 1.05, yb + 0.9, yb + 2.4, 0.05, o.volets));
            far.push(wq(s - 0.55, s + 0.55, yb + 0.85, yb + 2.45, 0.04, '#56718b'));
          }
        }
      }
      if (o.trame) for (let s = s0 + 3.2; s < s1 - 0.5; s += 3.2) near.push(wq(s - 0.16, s + 0.16, y0, y0 + floors * fh, 0.1, col.band || C.beton)); // trame de poteaux en béton
      const m = W((s0 + s1) / 2, y0 + floors * fh / 2, 0);
      out.push({ c: m, near: merge(near), far: merge(far) });
    }
    return out;
  }

  // Barre à toit-terrasse : corps de brique, soubassement et acrotère en béton, bandeaux de fenêtres sur les côtés
  // demandés (sides : 'nsew'), édicules et lanterneaux sur le toit. Renvoie une unité { c, layers, ombres }.
  function barre(o) {
    const { x0, z0, x1, z1, floors, fh = 3.4, wall = C.brick, sides = 'nsew', seed = 0 } = o, H = 0.5 + floors * fh + 0.3;
    const body = boxc([x0, 0, z0], [x1, H, z1], wall, C.roof), det = [];
    det.push(P.box([x0 - 0.08, 0, z0 - 0.08], [x1 + 0.08, 0.5, z1 + 0.08], C.beton)); // soubassement
    const t = 0.3, ph = 0.55, A = (a, b) => det.push(P.box(a, b, o.acrotere || C.beton));
    A([x0 - 0.12, H, z0 - 0.12], [x1 + 0.12, H + ph, z0 + t]); A([x0 - 0.12, H, z1 - t], [x1 + 0.12, H + ph, z1 + 0.12]);
    A([x0 - 0.12, H, z0 + t], [x0 + t, H + ph, z1 - t]); A([x1 - t, H, z0 + t], [x1 + 0.12, H + ph, z1 - t]);
    const lx = x1 - x0 > z1 - z0, L = lx ? x1 - x0 : z1 - z0;
    for (let k = 0; k < Math.floor(L / 14); k++) { // édicules techniques et lanterneaux
      const s = (k + 0.5) * L / Math.floor(L / 14), r = hs(seed + k * 3.3);
      const cx = lx ? x0 + s : (x0 + x1) / 2 + (r - 0.5) * 2, cz = lx ? (z0 + z1) / 2 + (r - 0.5) * 2 : z0 + s;
      if (r > 0.45) det.push(P.box([cx - 1.4, H, cz - 1], [cx + 1.4, H + 1.6, cz + 1], '#c4bfb4'));
      else det.push(lx ? quad([[cx - 3, H + 0.02, cz - 0.8], [cx + 3, H + 0.02, cz - 0.8], [cx + 3, H + 0.02, cz + 0.8], [cx - 3, H + 0.02, cz + 0.8]], '#9fc0d8')
        : quad([[cx - 0.8, H + 0.02, cz - 3], [cx + 0.8, H + 0.02, cz - 3], [cx + 0.8, H + 0.02, cz + 3], [cx - 0.8, H + 0.02, cz + 3]], '#9fc0d8'));
    }
    const F = { floors, fh, seed, kind: o.kind, pitch: o.pitch, col: o.col, trame: o.trame, volets: o.volets };
    if (sides.includes('s')) det.push(...facade({ ...F, a: [x0, z1], u: [1, 0], n: [0, 1], len: x1 - x0 }));
    if (sides.includes('n')) det.push(...facade({ ...F, a: [x1, z0], u: [-1, 0], n: [0, -1], len: x1 - x0, seed: seed + 1 }));
    if (sides.includes('e')) det.push(...facade({ ...F, a: [x1, z1], u: [0, -1], n: [1, 0], len: z1 - z0, seed: seed + 2 }));
    if (sides.includes('w')) det.push(...facade({ ...F, a: [x0, z0], u: [0, 1], n: [-1, 0], len: z1 - z0, seed: seed + 3 }));
    return { c: [(x0 + x1) / 2, H / 2, (z0 + z1) / 2], layers: [[body], det], ombres: [ombreBoite(x0, z0, x1, z1, H + ph)] };
  }
  // Bâtiment à deux pans de tuiles (élevage, clinique des grands animaux) : faîtage dans le sens de la longueur.
  function grange(o) {
    const { x0, z0, x1, z1, hw = 4.5, hr = 7.5, wall = C.stone, seed = 0 } = o, lx = x1 - x0 > z1 - z0, e = 0.5, det = [];
    const body = P.box([x0, 0, z0], [x1, hw, z1], wall), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, inn = [cx, hw, cz];
    if (lx) {
      const r0 = [x0 - e, hr, cz], r1 = [x1 + e, hr, cz];
      det.push(quad([[x0 - e, hw - 0.3, z0 - e], [x1 + e, hw - 0.3, z0 - e], r1, r0], C.tile, inn), quad([[x1 + e, hw - 0.3, z1 + e], [x0 - e, hw - 0.3, z1 + e], r0, r1], C.tileD, inn),
        quad([[x0, hw, z0], [x0, hw, z1], [x0, hr - 0.3, cz]], wall, inn), quad([[x1, hw, z1], [x1, hw, z0], [x1, hr - 0.3, cz]], wall, inn));
      for (let x = x0 + 3; x < x1 - 2; x += 6) det.push(quad([[x - 1.2, hr - 0.9, z0 + 0.4], [x + 1.2, hr - 0.9, z0 + 0.4], [x + 1.2, hr - 0.25, cz - 0.3], [x - 1.2, hr - 0.25, cz - 0.3]], '#c9d6dc', inn)); // plaques translucides
    } else {
      const r0 = [cx, hr, z0 - e], r1 = [cx, hr, z1 + e];
      det.push(quad([[x0 - e, hw - 0.3, z1 + e], [x0 - e, hw - 0.3, z0 - e], r0, r1], C.tile, inn), quad([[x1 + e, hw - 0.3, z0 - e], [x1 + e, hw - 0.3, z1 + e], r1, r0], C.tileD, inn),
        quad([[x0, hw, z0], [x1, hw, z0], [cx, hr - 0.3, z0]], wall, inn), quad([[x1, hw, z1], [x0, hw, z1], [cx, hr - 0.3, z1]], wall, inn));
    }
    const sides = lx ? [[[x0, z1], [1, 0], [0, 1], x1 - x0], [[x1, z0], [-1, 0], [0, -1], x1 - x0]] : [[[x1, z1], [0, -1], [1, 0], z1 - z0], [[x0, z0], [0, 1], [-1, 0], z1 - z0]];
    sides.forEach(([a, u, n, len], k) => {
      const W = (s, y, off) => [a[0] + u[0] * s + n[0] * off, y, a[1] + u[1] * s + n[1] * off];
      for (let s = 4; s < len - 2; s += 8) { // grandes portes coulissantes en bois et soubassement de brique
        det.push(quad([W(s - 1.6, 0, 0.05), W(s + 1.6, 0, 0.05), W(s + 1.6, 3.2, 0.05), W(s - 1.6, 3.2, 0.05)], k ? '#7a5a3c' : '#8c6a48', W(s, 1, -1)));
        det.push(quad([W(s + 2.4, 2.2, 0.05), W(s + 3.8, 2.2, 0.05), W(s + 3.8, 3.4, 0.05), W(s + 2.4, 3.4, 0.05)], C.glass[(s + seed) % 3 | 0], W(s, 1, -1)));
      }
      det.push(quad([W(0, 0, 0.03), W(len, 0, 0.03), W(len, 0.9, 0.03), W(0, 0.9, 0.03)], C.brick2, W(len / 2, 0.4, -1)));
    });
    return { c: [cx, hw / 2, cz], layers: [[body], det], ombres: [ombreBoite(x0, z0, x1, z1, hr * 0.85)] };
  }

  // --- ombres portées (en 2D, sous tous les volumes) ---
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function ombreBoite(x0, z0, x1, z1, h) {
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    return hull([...c, ...c.map(([x, z]) => [x + OMB[0] * h, z + OMB[1] * h])]);
  }
  // Ombre d'une boule (houppier) de rayon r à la hauteur y, plus celle du tronc.
  function ombreArbre(x, z, r, y, tronc = 0.25) {
    const cx = x + OMB[0] * y, cz = z + OMB[1] * y, l = Math.hypot(OMB[0], OMB[1]), d = [OMB[0] / l, OMB[1] / l], pe = [-d[1], d[0]], st = 1 / SOLEIL[1], out = [];
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * st; out.push([cx + pe[0] * c + d[0] * s, cz + pe[1] * c + d[1] * s]); }
    return [out, [[x + pe[0] * tronc, z + pe[1] * tronc], [x - pe[0] * tronc, z - pe[1] * tronc], [cx - pe[0] * tronc, cz - pe[1] * tronc], [cx + pe[0] * tronc, cz + pe[1] * tronc]]];
  }
  SX.envtOmbreArbre = ombreArbre; SX.envtOmbreBoite = ombreBoite;
  const fwd = (cam) => [Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)];
  // Polygone 3D coupé au plan proche de la caméra, puis projeté (null s'il est entièrement derrière).
  function projClip(pts, cam) {
    const f = fwd(cam), d = (p) => (p[0] - cam.pos[0]) * f[0] + (p[1] - cam.pos[1]) * f[1] + (p[2] - cam.pos[2]) * f[2] - 0.15, out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], da = d(a), db = d(b);
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); }
    }
    if (out.length < 3) return null;
    const q = out.map((p) => P.project(p, cam));
    return q.every(Boolean) ? q : null;
  }
  function peindreOmbres(g, cam, polys, alpha = 0.42) {
    g.fillStyle = `rgba(52,34,78,${alpha})`; g.beginPath(); // un seul tracé : les ombres qui se recouvrent ne foncent pas deux fois
    let any = false;
    for (const poly of polys) {
      let q = projClip(poly.map(([x, z]) => [x, 0.03, z], cam), cam);
      if (!q) continue;
      let ar = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; ar += a[0] * b[1] - b[0] * a[1]; }
      if (ar < 0) q = q.slice().reverse();
      g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); any = true;
    }
    if (any) g.fill();
  }
  SX.envtOmbres = peindreOmbres;

  // --- végétation ---
  const ell = (c, rx, ry, rz, col, n) => M.ell(c, rx, ry, rz, col, n);
  function pin(x, z, s = 1, seed = 0) { // pin parasol : fût élancé un peu penché, houppier plat en ombrelle
    const lean = (hs(seed) - 0.5) * 0.25, H = 9 * s, top = [x + lean * H, H, z + (hs(seed + 1) - 0.5) * 1.2];
    const trunk = P.transform(P.cyl(0, 0, 0.32 * s, 0.2 * s, 0, H, C.trunk, 5), { rz: -lean, t: [x, 0, z] });
    const can = [ell(top, 3.6 * s, 1.1 * s, 3.3 * s, C.pin, 8), ell([top[0] + 1.2 * s, top[1] + 0.7 * s, top[2] - 0.6 * s], 2.4 * s, 0.8 * s, 2.2 * s, C.pin2, 7)];
    const loin = merge([P.transform(P.cyl(0, 0, 0.3 * s, 0.2 * s, 0, H, C.trunk, 4), { rz: -lean, t: [x, 0, z] }), ell([top[0] + 0.4 * s, top[1] + 0.2 * s, top[2]], 3.8 * s, 1.3 * s, 3.5 * s, C.pin, 6)]);
    return { mesh: { c: top, near: merge([trunk, ...can]), far: loin }, c: [x, H * 0.6, z], ombres: ombreArbre(top[0], top[2], 3.4 * s, H) };
  }
  function platane(x, z, s = 1, seed = 0) { // platane : tronc clair tacheté, trois masses de feuillage
    const H = 6 * s, r = (k) => hs(seed * 3.1 + k);
    const trunk = merge([P.cyl(x, z, 0.3 * s, 0.22 * s, 0, H, C.bark, 5), P.box([x - 0.31 * s, 1.2 * s, z - 0.05], [x - 0.2 * s, 2.2 * s, z + 0.2], '#8f8466')]);
    const can = [ell([x, H + 1.5 * s, z], 2.8 * s, 2.3 * s, 2.8 * s, C.plat, 7), ell([x + 1.4 * s * (r(1) - 0.3), H + 2.8 * s, z - 0.6 * s], 2 * s, 1.7 * s, 2 * s, C.plat2, 6),
      ell([x - 1.3 * s, H + 0.9 * s, z + 0.8 * s * r(2)], 1.8 * s, 1.5 * s, 1.8 * s, C.plat2, 6)];
    const loin = merge([P.cyl(x, z, 0.3 * s, 0.22 * s, 0, H, C.bark, 4), ell([x, H + 1.8 * s, z], 3 * s, 2.7 * s, 3 * s, C.plat, 6)]);
    return { mesh: { c: [x, H, z], near: merge([trunk, ...can]), far: loin }, c: [x, H * 0.7, z], ombres: ombreArbre(x, z, 2.8 * s, H + 1.5 * s) };
  }
  function cypres(x, z, s = 1) {
    return { mesh: merge([P.cyl(x, z, 0.9 * s, 0.05, 0.3, 9 * s, C.cypres, 6), P.cyl(x, z, 0.18, 0.18, 0, 0.4, C.trunk, 4)]), c: [x, 4 * s, z], ombres: ombreArbre(x, z, 0.8 * s, 4.5 * s, 0.4) };
  }

  // --- mobilier et accessoires ---
  const prop = (mesh, x, z, ombres = [], layer = 0) => ({ mesh, c: [x, 0.5, z], ombres, layer });
  function lampadaire(x, z) {
    return prop(merge([P.box([x - 0.07, 0, z - 0.07], [x + 0.07, 4.2, z + 0.07], '#3d4a4f'), P.box([x - 0.06, 4.1, z - 0.06], [x + 0.75, 4.2, z + 0.06], '#3d4a4f'),
      P.box([x + 0.45, 3.85, z - 0.2], [x + 1.0, 4.1, z + 0.2], '#3d4a4f'), quad([[x + 0.5, 3.84, z - 0.15], [x + 0.95, 3.84, z - 0.15], [x + 0.95, 3.84, z + 0.15], [x + 0.5, 3.84, z + 0.15]], '#fff3cf')]),
    x, z, [ombreBoite(x - 0.07, z - 0.07, x + 0.07, z + 0.07, 4.2)]);
  }
  function banc(x, z, ry = 0) {
    const m = merge([P.box([-0.9, 0.42, -0.22], [0.9, 0.48, 0.22], '#a86f3f'), P.box([-0.9, 0.55, -0.26], [0.9, 0.9, -0.2], '#a86f3f'),
      ...[-0.75, 0.75].map((dx) => P.box([dx - 0.05, 0, -0.24], [dx + 0.05, 0.55, 0.2], '#3d4a4f'))]);
    return prop(P.transform(m, { ry, t: [x, 0, z] }), x, z, [ombreBoite(x - 0.9, z - 0.25, x + 0.9, z + 0.25, 0.7)]);
  }
  function poubelle(x, z) { return prop(P.cyl(x, z, 0.25, 0.25, 0, 0.9, '#2f5d46', 6), x, z, [ombreBoite(x - 0.25, z - 0.25, x + 0.25, z + 0.25, 0.9)]); }
  function panneau(x, z, seed = 0) { // plan du campus sans texte : pavés de couleur et allées
    const parts = [P.box([x - 1.05, 0, z - 0.06], [x - 0.95, 2.2, z + 0.06], '#3d4a4f'), P.box([x + 0.95, 0, z - 0.06], [x + 1.05, 2.2, z + 0.06], '#3d4a4f'),
      P.box([x - 1, 0.9, z - 0.05], [x + 1, 2.1, z + 0.05], '#2f5d4a')];
    const zf = z + 0.07, inn = [x, 1.5, z];
    for (let k = 0; k < 5; k++) { const r = hs(seed + k * 1.3), px = x - 0.85 + r * 1.3, py = 1.05 + hs(seed + k * 2.9) * 0.75; parts.push(quad([[px, py, zf], [px + 0.3, py, zf], [px + 0.3, py + 0.2, zf], [px, py + 0.2, zf]], ['#f2efe6', '#e2863a', '#8db552', '#a9cfe9', '#f2efe6'][k], inn)); }
    parts.push(quad([[x - 0.9, 1.92, zf], [x + 0.9, 1.92, zf], [x + 0.9, 2.0, zf], [x - 0.9, 2.0, zf]], '#f2efe6', inn));
    return prop(merge(parts), x, z, [ombreBoite(x - 1, z - 0.06, x + 1, z + 0.06, 2.1)]);
  }
  function massif(x0, z0, x1, z1, seed = 0) { // massif fleuri : bordure de béton, terre, fleurs en touffes de couleur
    const out = [prop(boxc([x0, 0, z0], [x1, 0.35, z1], C.beton, '#5b8a3a'), (x0 + x1) / 2, (z0 + z1) / 2)], fl = [];
    const cols = ['#e8475f', '#f5c242', '#b06ad6', '#ffffff', '#ff8a3d'];
    for (let k = 0; k < Math.round((x1 - x0) * (z1 - z0) * 1.6); k++) {
      const x = x0 + 0.25 + hs(seed + k * 1.7) * (x1 - x0 - 0.5), z = z0 + 0.25 + hs(seed + k * 2.3) * (z1 - z0 - 0.5), c = cols[Math.floor(hs(seed + k * 3.1) * cols.length)];
      fl.push(quad([[x - 0.18, 0.36, z - 0.18], [x + 0.18, 0.36, z - 0.18], [x + 0.18, 0.62, z], [x - 0.18, 0.62, z]], c));
    }
    out.push(prop(merge(fl), (x0 + x1) / 2, (z0 + z1) / 2, [], 1));
    return out;
  }
  function haie(x0, z0, x1, z1) { return prop(boxc([x0, 0, z0], [x1, 0.75, z1], C.haie, '#6b9e48'), (x0 + x1) / 2, (z0 + z1) / 2, [ombreBoite(x0, z0, x1, z1, 0.75)]); }
  function veloGare(x, z, seed) { // vélo simplifié garé dans un arceau : deux roues, cadre, guidon
    const c = ['#c0392b', '#2b6cb0', '#2f855a', '#e0b040', '#444444'][Math.floor(hs(seed) * 5)], wh = (zc) => {
      const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; pts.push([x, 0.33 + Math.sin(a) * 0.32, zc + Math.cos(a) * 0.32]); } return quad(pts, '#2b2b2b');
    };
    return merge([wh(z - 0.5), wh(z + 0.5), quad([[x, 0.35, z - 0.5], [x, 0.85, z - 0.05], [x, 0.85, z + 0.4], [x, 0.4, z + 0.05]], c),
      P.box([x - 0.28, 0.95, z + 0.38], [x + 0.28, 0.99, z + 0.44], '#2b2b2b'), P.box([x - 0.09, 0.88, z - 0.2], [x + 0.09, 0.93, z - 0.02], '#2b2b2b')]);
  }
  function parcVelos(x0, z) { // abri à vélos : toit en appentis sur poteaux, arceaux, vélos garés
    const x1 = x0 + 7, parts = [P.box([x0, 2.2, z - 1.4], [x1, 2.32, z + 1.2], '#9aa6ab'), ...[x0 + 0.2, x1 - 0.2].map((x) => P.box([x - 0.06, 0, z - 1.3], [x + 0.06, 2.2, z - 1.18], '#3d4a4f'))];
    for (let k = 0; k < 7; k++) {
      const x = x0 + 0.5 + k * 1.0;
      parts.push(quad([[x, 0, z - 0.1], [x, 0.75, z - 0.1], [x, 0.75, z + 0.1], [x, 0, z + 0.1]], '#8a9397'));
      if (hs(k * 4.7) > 0.25) parts.push(veloGare(x + 0.12, z, k + 3));
    }
    return prop(merge(parts), (x0 + x1) / 2, z, [ombreBoite(x0, z - 1.4, x1, z + 1.2, 2.3)]);
  }
  function drapeau(x, z, t) { // drapeau français qui ondule
    const parts = [P.cyl(x, z, 0.06, 0.04, 0, 8, '#d8d8d8', 4)];
    ['#2b4fa0', '#f4f4f0', '#d33a3a'].forEach((c, k) => {
      const w = (u) => Math.sin(t * 5 - u * 2) * 0.15 * u, u0 = k * 0.6, u1 = u0 + 0.6;
      parts.push(quad([[x + u0, 6.6, z + w(u0)], [x + u1, 6.6 - u1 * 0.05, z + w(u1)], [x + u1, 7.8 - u1 * 0.05, z + w(u1)], [x + u0, 7.8, z + w(u0)]], c));
    });
    return prop(merge(parts), x, z, [ombreBoite(x - 0.05, z - 0.05, x + 0.05, z + 0.05, 7.8)]);
  }
  function voiture(x, z, seed) {
    const c = ['#c7ccd1', '#3a4a5c', '#f4f4f0', '#a33a2f', '#2c2c2c', '#6d8fb3'][Math.floor(hs(seed) * 6)];
    return prop(merge([P.box([x - 0.85, 0.25, z - 2.1], [x + 0.85, 0.95, z + 2.1], c), P.box([x - 0.75, 0.95, z - 1.1], [x + 0.75, 1.45, z + 0.9], '#3b4b5c')]), x, z, [ombreBoite(x - 0.85, z - 2.1, x + 0.85, z + 2.1, 1.3)]);
  }
  // Animaux du pré, en quelques pavés (vus de loin) ; la tête broute ou se relève selon t.
  function bete(kind, x, z, ry, t, seed) {
    const r = hs(seed), up = Math.sin(t * 0.9 + seed * 2) > 0.3 ? 0.35 : 0, parts = [];
    const D = { vache: { c: r > 0.5 ? '#d9a45c' : '#c08a4a', L: 1.0, H: 0.75, W: 0.38, b: 0.6, hd: '#c8935a' }, mouton: { c: '#efeadf', L: 0.55, H: 0.45, W: 0.3, b: 0.3, hd: '#3a3330' },
      cheval: { c: r > 0.5 ? '#7a4a2c' : '#3a2a22', L: 0.95, H: 0.95, W: 0.3, b: 0.8, hd: '#5a3a26' } }[kind];
    parts.push(P.box([-D.W, D.b, -D.L], [D.W, D.b + D.H * 0.75, D.L], D.c));
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(P.box([lx * D.W * 0.6 - 0.06, 0, lz * D.L * 0.75 - 0.06], [lx * D.W * 0.6 + 0.06, D.b, lz * D.L * 0.75 + 0.06], kind === 'mouton' ? '#3a3330' : D.c));
    const hy = D.b + D.H * (kind === 'cheval' ? 1.1 : 0.55) + up - 0.35;
    parts.push(P.box([-D.W * 0.55, hy - 0.2, D.L - 0.05], [D.W * 0.55, hy + 0.2, D.L + 0.5], D.hd));
    if (kind === 'cheval') parts.push(P.box([-0.12, D.b + D.H * 0.5, D.L - 0.3], [0.12, hy + 0.1, D.L + 0.05], '#2a1d16'));
    if (kind === 'vache' && r < 0.3) parts.push(quad([[D.W + 0.01, D.b + 0.2, -0.3], [D.W + 0.01, D.b + 0.2, 0.3], [D.W + 0.01, D.b + 0.5, 0.2], [D.W + 0.01, D.b + 0.5, -0.4]], '#f4efe2', [0, D.b + 0.3, 0]));
    const m = P.transform(merge(parts), { ry, t: [x, 0, z] });
    return prop(m, x, z, [ombreBoite(x - D.L, z - D.L, x + D.L, z + D.L, D.b + D.H * 0.6)]);
  }

  // --- plan du campus (en mètres ; +z vers le chemin des Capelles, l'entrée regarde +z) ---
  SX.ENVT_PLAN = { entree: { x0: -7, x1: 7, z0: 5, z1: 8, H: 13.4 }, principal: { x0: -34, x1: 34, z0: -5, z1: 5 }, pre: { x0: 42, x1: 96, z0: -36, z1: 22 }, allee: { x0: -2.5, x1: 2.5, z0: 9, z1: 56 } };
  const PL = SX.ENVT_PLAN;

  // Avant-corps d'entrée : hall vitré au rez-de-chaussée, étages à brise-soleil verticaux, attique de béton marqué « ENVT »,
  // grand auvent sur poteaux, perron de trois marches.
  function entree() {
    const { x0, x1, z0, z1, H } = PL.entree, body = boxc([x0, 0, z0], [x1, H, z1], C.brick, C.roof), det = [], zf = z1, inn = [0, 6, (z0 + z1) / 2];
    const F = (xa, xb, ya, yb, off, c) => quad([[xa, ya, zf + off], [xb, ya, zf + off], [xb, yb, zf + off], [xa, yb, zf + off]], c, inn);
    det.push(P.box([x0 - 0.1, 0, z0], [x1 + 0.1, 0.45, z1 + 0.1], C.beton));
    det.push(F(x0 + 0.3, x1 - 0.3, 0.45, 3.7, 0.03, C.frame)); // hall : vitrage toute hauteur
    for (let x = x0 + 0.4; x < x1 - 0.5; x += 1.1) det.push(F(x + 0.05, x + 1.0, 0.5, 3.6, 0.05, Math.abs(x + 0.55) < 1.2 ? '#2a3a48' : C.glass[Math.floor(hs(x * 7) * 4)]));
    det.push(F(-0.08, 0.08, 1.0, 1.9, 0.08, '#c9c9c9')); // poignées de la porte
    for (let f = 0; f < 2; f++) { // étages : bandes vitrées et brise-soleil
      const yb = 4.2 + f * 3.4;
      det.push(F(x0 + 0.3, x1 - 0.3, yb - 0.25, yb + 0.05, 0.04, C.band), F(x0 + 0.3, x1 - 0.3, yb + 0.8, yb + 2.8, 0.04, C.glass[f ? 3 : 2]));
    }
    for (let x = x0 + 0.6; x <= x1 - 0.5; x += 0.9) det.push(quad([[x, 4.0, zf], [x, 4.0, zf + 0.7], [x, 11.1, zf + 0.7], [x, 11.1, zf]], C.band)); // brise-soleil
    det.push(P.box([x0 - 0.15, 11.1, z0 - 0.1], [x1 + 0.15, H + 0.3, z1 + 0.15], C.band)); // attique
    // « ENVT » en lettres de bronze, sobres
    const ink = '#4a3a2c', zt = z1 + 0.17, lt = [];
    const R = (xa, ya, xb, yb) => lt.push(quad([[xa, ya, zt], [xb, ya, zt], [xb, yb, zt], [xa, yb, zt]], ink, inn));
    const Pg = (pts) => lt.push(quad(pts.map(([x, y]) => [x, y, zt]), ink, inn));
    const y0 = 11.75, y1 = 13.15, w = 0.2;
    let x = -2.6; R(x, y0, x + w, y1); R(x, y1 - w, x + 0.9, y1); R(x, (y0 + y1) / 2 - w / 2, x + 0.75, (y0 + y1) / 2 + w / 2); R(x, y0, x + 0.9, y0 + w); // E
    x = -1.35; R(x, y0, x + w, y1); R(x + 0.8, y0, x + 1.0, y1); Pg([[x, y1], [x + w + 0.05, y1], [x + 1.0, y0], [x + 0.95 - w, y0]]); // N
    x = -0.05; Pg([[x, y1], [x + w + 0.03, y1], [x + 0.55, y0 + 0.02], [x + 0.45, y0]]); Pg([[x + 1.1, y1], [x + 0.87, y1], [x + 0.45, y0 + 0.02], [x + 0.6, y0]]); // V
    x = 1.35; R(x, y1 - w, x + 1.1, y1); R(x + 0.45, y0, x + 0.65, y1 - w); // T
    // auvent, poteaux, perron
    det.push(boxc([-9, 3.75, z1], [9, 4.15, 12.6], C.band, '#c9c4b8'));
    for (const px of [-8.4, -3.2, 3.2, 8.4]) det.push(P.cyl(px, 12.2, 0.16, 0.16, 0, 3.75, C.band, 6));
    for (let k = 0; k < 3; k++) det.push(P.box([-6 - k * 0.4, 0, z1], [6 + k * 0.4, 0.45 - k * 0.15, z1 + 0.5 + k * 0.45], '#d8d0c0'));
    return { c: [0, H / 2, (z0 + z1) / 2 + 2], layers: [[body], det, [merge(lt)]], ombres: [ombreBoite(x0, z0, x1, z1, H), ombreBoite(-9, z1, 9, 12.6, 4.15)] };
  }
  // Solide à base polygonale (sens quelconque) et hauteurs par sommet : murs, toit en pente, fond ; centre pour le tri des faces.
  function solide(base, hts, c, top) {
    const n = base.length, verts = [...base.map(([x, z]) => [x, 0, z]), ...base.map(([x, z], k) => [x, hts[k], z])];
    const ctr = verts.reduce((a, v) => [a[0] + v[0] / (2 * n), a[1] + v[1] / (2 * n), a[2] + v[2] / (2 * n)], [0, 0, 0]);
    verts.push(ctr);
    const faces = [{ i: [...Array(n).keys()], c, ci: 2 * n }, { i: [...Array(n).keys()].map((k) => n + k), c: top || c, ci: 2 * n }];
    for (let k = 0; k < n; k++) faces.push({ i: [k, (k + 1) % n, n + (k + 1) % n, n + k], c, ci: 2 * n });
    return { verts, faces };
  }
  // Amphithéâtre : volume en éventail derrière le bâtiment principal, toit en pente qui monte vers le fond, pignon vitré.
  function amphiBat() {
    const body = solide([[-14, -5.2], [-6, -5.2], [-2, -21], [-18, -21]], [6, 6, 9.5, 9.5], C.brick2, C.roof), inn = [-10, 3, -12], det = [];
    det.push(quad([[-13.6, 0.5, -5.25], [-6.4, 0.5, -5.25], [-6.4, 5.4, -5.25], [-13.6, 5.4, -5.25]], C.glass[2], inn));
    for (let x = -13.2; x < -6.4; x += 1.2) det.push(quad([[x, 0.5, -5.3], [x + 0.15, 0.5, -5.3], [x + 0.15, 5.4, -5.3], [x, 5.4, -5.3]], C.band, inn));
    det.push(quad([[-18.05, 8.6, -21], [-14.05, 5.1, -5.2], [-14.05, 5.6, -5.2], [-18.05, 9.1, -21]], C.band, inn), quad([[-1.95, 8.6, -21], [-5.95, 5.1, -5.2], [-5.95, 5.6, -5.2], [-1.95, 9.1, -21]], C.band, inn));
    return { c: [-10, 4, -13], layers: [[body], det], ombres: [hull([[-14, -5.2], [-6, -5.2], [-2, -21], [-18, -21], ...[[-14, -5.2], [-6, -5.2]].map(([x, z]) => [x + OMB[0] * 6, z + OMB[1] * 6]), ...[[-2, -21], [-18, -21]].map(([x, z]) => [x + OMB[0] * 9.5, z + OMB[1] * 9.5])])] };
  }
  // Bibliothèque et restaurant : pavillon vitré d'un niveau, toit débordant.
  function pavillon(x0, z0, x1, z1) {
    const det = [boxc([x0 - 1.2, 3.6, z0 - 1.2], [x1 + 1.2, 4.1, z1 + 1.2], C.band, C.roof)];
    const u = barre({ x0, z0, x1, z1, floors: 1, wall: C.white, seed: 41, sides: 'nsew' });
    u.layers[1].push(...det); u.ombres = [ombreBoite(x0 - 1.2, z0 - 1.2, x1 + 1.2, z1 + 1.2, 4.1)];
    return u;
  }

  let UNITS = null, SOLS = null, CAMPUS = null;
  function build() {
    if (UNITS) return;
    const U = [], props = [];
    // bâtiments d'enseignement
    U.push(barre({ x0: -34, z0: -5, x1: -7, z1: 5, floors: 3, seed: 1, trame: true }), barre({ x0: 7, z0: -5, x1: 34, z1: 5, floors: 3, seed: 2, trame: true }));
    U.push(barre({ x0: -7, z0: -5, x1: 7, z1: 5, floors: 3, seed: 9, sides: 'n' }));
    U.push(entree());
    U.push(barre({ x0: -34, z0: 5, x1: -26, z1: 24, floors: 2, wall: C.brick2, seed: 3, sides: 'swe' }), barre({ x0: 26, z0: 5, x1: 34, z1: 24, floors: 2, wall: C.brick2, seed: 4, sides: 'swe' }));
    U.push(amphiBat(), pavillon(6, -20, 22, -9));
    U.push(barre({ x0: 34, z0: -16, x1: 38, z1: 2, floors: 3, wall: C.brick2, seed: 5, sides: 'ne' })); // liaison vers les laboratoires
    U.push(barre({ x0: -30, z0: -40, x1: 30, z1: -31, floors: 2, seed: 6, trame: true })); // laboratoires, en retrait
    // cliniques (béton blanc, stores bleus), clinique des grands animaux à toit de tuiles
    const clin = { wall: C.white, col: { frame: '#7d8a96', store: ['#3b6fb0', '#5d8fd0', '#3b6fb0', '#e9ecef'], band: '#d9dde0' } };
    U.push(barre({ x0: -78, z0: -30, x1: -46, z1: -18, floors: 2, seed: 11, ...clin }), barre({ x0: -78, z0: -18, x1: -66, z1: 8, floors: 2, seed: 12, ...clin }));
    U.push(grange({ x0: -60, z0: -12, x1: -44, z1: 2, wall: C.white, seed: 13 }));
    // résidence des étudiants
    U.push(barre({ x0: -100, z0: -8, x1: -90, z1: 40, floors: 4, wall: C.ochre, kind: 'fenetres', pitch: 2.6, volets: '#5f8f6a', seed: 14 }));
    // élevage
    U.push(grange({ x0: 45, z0: -58, x1: 75, z1: -48, seed: 21 }), grange({ x0: 78, z0: -60, x1: 96, z1: -48, seed: 22, hw: 4, hr: 6.5 }), grange({ x0: 100, z0: -40, x1: 110, z1: -14, seed: 23 }));
    U.push({ c: [116, 6, -50], layers: [[P.cyl(116, -50, 2.2, 2.2, 0, 11, '#cfd3d4', 8), P.cyl(116, -50, 2.3, 0.3, 11, 13, '#9aa1a3', 8)]], ombres: [ombreBoite(114, -52, 118, -48, 12)] });
    // végétation
    const pins = [[-22, 38], [-31, 30], [-24, 52], [-38, 46], [17, 40], [27, 30], [35, 46], [-9, 23.5], [12, 24], [-48, 28], [-56, 44], [44, -4], [-20, -26], [10, -28], [-44, -40], [60, 34], [-84, 20], [-62, 30], [4, -46], [30, -50]];
    pins.forEach(([x, z], k) => props.push(pin(x, z, 0.85 + hs(k * 1.9) * 0.35, k)));
    const plat = [];
    for (const z of [14, 20, 44, 50]) for (const x of [-5.5, 5.5]) plat.push([x, z]);
    for (const x of [44, 52, 60, 68]) plat.push([x, 28], [x, 54]);
    plat.push([-40, 12], [-40, 20], [40, 12], [40, 20], [-60, 14], [-86, -14], [-86, 48], [22, -24], [-26, -24]);
    plat.forEach(([x, z], k) => props.push(platane(x, z, 0.9 + hs(k * 2.7) * 0.25, k)));
    for (let k = 0; k < 8; k++) props.push(cypres(-36 + k * 3, -46), cypres(100 + (k % 4) * 3, 30 + Math.floor(k / 4) * 3));
    for (let k = 0; k < 10; k++) props.push(cypres(120, -30 + k * 4.5, 0.9));
    // haies, massifs, mobilier
    props.push(haie(-25, 26, -3.5, 26.8), haie(3.5, 26, 25, 26.8), haie(-25, 31.3, -9, 32.1), haie(9, 31.3, 25, 32.1));
    props.push(haie(-25.5, 6, -14, 6.8), haie(14, 6, 25.5, 6.8), haie(-41, 0, -40.2, 30), haie(40.2, 0, 41, 30));
    props.push(...massif(4, 14.6, 10, 17.4, 1), ...massif(-10, 14.6, -4, 17.4, 2), ...massif(-12.5, 7.5, -9.5, 11.5, 3), ...massif(9.5, 7.5, 12.5, 11.5, 4));
    props.push(parcVelos(-12.5, 21));
    for (const z of [15, 23, 35, 43, 51]) props.push(lampadaire(-3.3, z), lampadaire(3.3, z));
    for (const x of [-18, -10, 10, 18]) props.push(lampadaire(x, 27));
    props.push(banc(7, 25.3), banc(-17, 25.3), banc(14, 25.3), banc(-7.5, 13.2), banc(7.5, 13.2), banc(-20, 33.2, Math.PI), banc(20, 33.2, Math.PI));
    props.push(poubelle(5.6, 25.4), poubelle(-5.4, 13.3), panneau(5.2, 33.8, 7), panneau(-46, 10, 9));
    for (let k = 0; k < 14; k++) props.push(voiture(44 + (k % 7) * 3.6, k < 7 ? 36 : 46, k + 5));
    // clôture du pré : poteaux et deux lisses
    const { x0, x1, z0, z1 } = PL.pre, clo = [];
    const lisse = (a, b) => [0.55, 1.05].forEach((y) => clo.push(quad([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 0.1, b[1]], [a[0], y + 0.1, a[1]]], '#d9cfb8')));
    const cot = [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]];
    for (const [a, b] of cot) {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.5);
      for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; clo.push(quad([[x - 0.08, 0, z], [x + 0.08, 0, z], [x + 0.08, 1.25, z], [x - 0.08, 1.25, z]], '#8a6a48')); }
      for (let k = 0; k < 3; k++) lisse([a[0] + (b[0] - a[0]) * k / 3, a[1] + (b[1] - a[1]) * k / 3], [a[0] + (b[0] - a[0]) * (k + 1) / 3, a[1] + (b[1] - a[1]) * (k + 1) / 3]);
    }
    U.push({ c: [(x0 + x1) / 2, 0.6, (z0 + z1) / 2], layers: [[merge(clo)]], ombres: [] });
    // carrière de sable près des cliniques, lisses blanches
    const car = [];
    for (const [a, b] of [[[-44, -44], [-30, -44]], [[-30, -44], [-30, -34]], [[-30, -34], [-44, -34]], [[-44, -34], [-44, -44]]]) [0.6, 1.1].forEach((y) => car.push(quad([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 0.12, b[1]], [a[0], y + 0.12, a[1]]], '#f4f4f0')));
    U.push({ c: [-37, 0.6, -39], layers: [[merge(car)]], ombres: [] });
    // mur de clôture sur le chemin, piliers du portail
    const mur = [];
    for (const [a, b] of [[-120, -6], [6, 120]]) for (let k = 0; k < 6; k++) mur.push(boxc([a + (b - a) * k / 6, 0, 56], [a + (b - a) * (k + 1) / 6, 1.4, 56.4], C.brick2, C.beton));
    mur.push(P.box([-6.6, 0, 55.6], [-5.4, 2.6, 56.8], C.brick), P.box([5.4, 0, 55.6], [6.6, 2.6, 56.8], C.brick));
    mur.forEach((m) => U.push({ c: m.verts[8], layers: [[m]], ombres: [] }));
    U.push({ c: [0, 0, 56], layers: [], ombres: [ombreBoite(-120, 56, -6, 56.4, 1.4), ombreBoite(6, 56, 120, 56.4, 1.4)] });
    // regroupement des accessoires par cases de 16 m : un appel de rendu par case, deux calques (objets, puis fleurs)
    const cells = new Map();
    for (const p of props) {
      const key = Math.floor(p.c[0] / 16) + ',' + Math.floor(p.c[2] / 16);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(p);
    }
    for (const list of cells.values()) {
      const c = [0, 0, 0]; list.forEach((p) => { c[0] += p.c[0] / list.length; c[1] += p.c[1] / list.length; c[2] += p.c[2] / list.length; });
      const layers = [0, 1].map((l) => list.filter((p) => (p.layer || 0) === l).map((p) => p.mesh)).filter((l) => l.length);
      U.push({ c, layers, ombres: list.flatMap((p) => p.ombres || []), props: list });
    }
    UNITS = U;
    // sol : pelouses tondues en bandes, pré, allées, parvis, parking, chemin
    // au-delà, le fond peint en 2D tient lieu de champs
    const terrain = [dalle(-104, -62, 42, 56, (i) => (i % 2 ? C.grass : C.grass2), 8), dalle(x0, z0, x1, z1, (i) => (i % 2 ? C.pre : C.pre2), 9), dalle(42, 22, 80, 56, C.grass, 12), dalle(42, -62, 120, -36, C.grass2, 13)];
    const allees = [dalle(PL.allee.x0, PL.allee.z0, PL.allee.x1, 56, C.gravel, 4), dalle(-40, 27.4, 40, 30.6, C.gravel, 4), dalle(-13, 8, 13, 14.2, C.parvis, 4),
      dalle(-38, 5, -34, 27.4, C.gravel, 6), dalle(34, 5, 38, 27.4, C.gravel, 6), dalle(38, 31, 72, 51, C.asph, 6), dalle(-125, 58, 125, 64, C.asph, 10), dalle(-125, 56.6, 125, 58, '#d6cfc2', 10),
      dalle(-44, -44, -30, -34, '#e2c99a', 7), dalle(-90, -30, -46, -24, C.asph, 8), dalle(-45, -8, 45, -6, C.gravel, 8), dalle(40, -16, 44, 22, C.gravel, 6), dalle(-34, -30, 34, -21, C.parvis, 10), dalle(-15, 18, -6, 23, C.parvis, 3)];
    const marques = [];
    for (let k = 0; k < 8; k++) marques.push(flat(42.2 + k * 3.6, 33.4, 42.35 + k * 3.6, 38.6, C.line, 0.01), flat(42.2 + k * 3.6, 43.4, 42.35 + k * 3.6, 48.6, C.line, 0.01));
    for (let x = -120; x < 120; x += 6) marques.push(flat(x, 60.9, x + 3, 61.1, C.line, 0.01));
    for (let x = -40; x < 40; x += 4) marques.push(flat(x, 27.4, x + 4, 27.6, '#c9b98f', 0.01), flat(x, 30.4, x + 4, 30.6, '#c9b98f', 0.01)); // bordures
    for (let k = 0; k < 46; k++) { // feuilles de platane tombées sur l'allée
      const x = -9 + hs(k * 1.31) * 16, z = 26.5 + hs(k * 2.17) * 6, a = hs(k * 3.7) * 6.3, r = 0.13 + hs(k * 5.3) * 0.08;
      marques.push(quad([0, 1, 2, 3].map((j) => [x + Math.cos(a + j * 1.57) * r * (j % 2 ? 0.6 : 1), 0.012, z + Math.sin(a + j * 1.57) * r * (j % 2 ? 0.6 : 1)]), ['#c99a45', '#a8743a', '#d8b35a', '#8f6a32'][k % 4]));
    }
    // campagne : champs en damier jusqu'à 600 m (blé mûr, chaumes, prairies, labours)
    const champs = [], CH = ['#c9b366', '#9fb258', '#86a84f', '#a98a5c', '#93b45e', '#7ea24c'];
    for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) {
      const xa = i * 100 + (hs(i * 7 + j) - 0.5) * 30, za = j * 100 + (hs(j * 5 + i) - 0.5) * 30;
      champs.push(flat(xa, za, xa + 100, za + 100, CH[Math.floor(hs(i * 13.1 + j * 7.7) * CH.length)], -0.05));
    }
    const quart = (f) => merge(champs.filter((m) => f(m.verts[0][0], m.verts[0][2])));
    SOLS = [[quart((x, z) => x < 0 && z < 0), quart((x, z) => x >= 0 && z < 0), quart((x, z) => x < 0 && z >= 0), quart((x, z) => x >= 0 && z >= 0)], terrain, allees, [merge(marques)]];
  }
  SX.envtUnits = () => (build(), UNITS);
  SX.envtSols = () => (build(), SOLS);
  // Bêtes du pré : 6 vaches blondes, 7 moutons, 3 chevaux, qui broutent en se déplaçant à peine.
  SX.envtBetes = (t) => Array.from({ length: 16 }, (_, k) => {
    const pre = PL.pre, x = pre.x0 + 5 + hs(k * 2.3) * (pre.x1 - pre.x0 - 10), z = pre.z0 + 5 + hs(k * 5.9) * (pre.z1 - pre.z0 - 10);
    return { k: k < 6 ? 'vache' : k < 13 ? 'mouton' : 'cheval', x: x + Math.sin(t * 0.3 + k) * 0.4, z, ry: hs(k * 7.7) * Math.PI * 2 };
  });
  // Tout le campus en un maillage (tests : couleurs, budget hors rendu).
  SX.envtCampus = () => {
    if (CAMPUS) return CAMPUS;
    build();
    const all = [];
    for (const u of UNITS) for (const l of u.layers) for (const m of l) all.push(m.near ? m.near : m);
    CAMPUS = merge(all);
    return CAMPUS;
  };

  // --- ciel, horizon, lointains (en 2D) ---
  function ciel(g, cam, t) {
    const sky = g.createLinearGradient(0, 0, 0, SX.H);
    sky.addColorStop(0, '#1a5cc0'); sky.addColorStop(0.5, '#4f96de'); sky.addColorStop(0.85, '#a9cfe6'); sky.addColorStop(1, '#f0dcb4');
    g.fillStyle = sky; g.fillRect(0, 0, SX.W, SX.H);
    const far = (az, el, d = 4000) => P.project([cam.pos[0] + Math.sin(az) * Math.cos(el) * d, cam.pos[1] + Math.sin(el) * d, cam.pos[2] + Math.cos(az) * Math.cos(el) * d], cam);
    // soleil : disque et halo quand il est dans le champ
    const s = P.project([cam.pos[0] + SOLEIL[0] * 4000, cam.pos[1] + SOLEIL[1] * 4000, cam.pos[2] + SOLEIL[2] * 4000], cam);
    if (s && s[0] > -60 && s[0] < SX.W + 60 && s[1] > -60) {
      for (let k = 5; k >= 1; k--) { g.fillStyle = `rgba(255,236,170,${0.07 + (5 - k) * 0.03})`; g.beginPath(); g.arc(s[0], s[1], 6 + k * 9, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(s[0], s[1], 7, 0, Math.PI * 2); g.fill();
    }
    // quelques cumulus blancs, accrochés au ciel (ils glissent quand le drone tourne)
    for (let k = 0; k < 7; k++) {
      const p = far(k * 0.9 + 0.3 + t * 0.004, 0.13 + hs(k * 3.3) * 0.22);
      if (!p || p[0] < -60 || p[0] > SX.W + 60) continue;
      const w = 10 + hs(k * 1.1) * 10;
      g.fillStyle = 'rgba(214,222,236,0.95)'; g.beginPath();
      for (let j = 0; j < 5; j++) g.arc(p[0] + (j - 2) * w * 0.45, p[1] + 2, w * 0.35, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff'; g.beginPath();
      for (let j = 0; j < 4; j++) g.arc(p[0] + (j - 1.5) * w * 0.42, p[1] - 1 - (j % 2) * 3, w * 0.33, 0, Math.PI * 2);
      g.fill();
    }
    // horizon : coteaux bleutés, rideau d'arbres, brume de chaleur
    const yH = Math.max(-20, Math.min(SX.H + 20, SX.H / 2 - cam.f * Math.tan(cam.pitch))); // ligne d'horizon (pas de roulis)
    const crest = (d, amp, seed) => {
      const pts = [];
      for (let k = -14; k <= 14; k++) {
        const az = cam.yaw + k * 0.09, hgt = amp * (0.55 + 0.45 * Math.sin(az * 3 + seed) * Math.sin(az * 7.3 + seed * 2));
        const q = P.project([cam.pos[0] + Math.sin(az) * d, hgt, cam.pos[2] + Math.cos(az) * d], cam);
        if (q) pts.push(q);
      }
      return pts;
    };
    const band = (pts, col) => {
      if (pts.length < 2) return;
      g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0], yH + 2);
      for (const q of pts) g.lineTo(q[0], q[1]);
      g.lineTo(pts[pts.length - 1][0], yH + 2); g.closePath(); g.fill();
    };
    band(crest(2600, 110, 1), '#a9bcc4');
    band(crest(1200, 26, 4), '#7f9a78');
    // Toulouse au loin, vers l'est : toits roses et un clocher, noyés dans la brume
    for (let k = 0; k < 26; k++) {
      const az = 1.35 + k * 0.012, hb = 10 + hs(k * 4.1) * 12 + (k === 11 ? 30 : 0), d = 4200;
      const a = P.project([cam.pos[0] + Math.sin(az) * d, hb, cam.pos[2] + Math.cos(az) * d], cam), b = P.project([cam.pos[0] + Math.sin(az + 0.011) * d, 0, cam.pos[2] + Math.cos(az + 0.011) * d], cam);
      if (!a || !b) continue;
      g.fillStyle = k === 11 ? '#cfa596' : ['#dcb3a0', '#d4ab9a', '#e2bfac'][k % 3];
      g.fillRect(Math.min(a[0], b[0]), a[1], Math.max(1, Math.abs(b[0] - a[0])), Math.max(1, b[1] - a[1]));
    }
    g.fillStyle = 'rgba(244,226,190,0.55)'; g.fillRect(0, yH - 7, SX.W, 9); // brume de chaleur au ras de l'horizon
    g.fillStyle = 'rgba(244,226,190,0.3)'; g.fillRect(0, yH - 14, SX.W, 7);
    // sol de fond : champs jusqu'à l'horizon
    const gnd = g.createLinearGradient(0, yH, 0, SX.H);
    gnd.addColorStop(0, '#c9c491'); gnd.addColorStop(0.25, '#9fb862'); gnd.addColorStop(1, '#86ae4c');
    g.fillStyle = gnd; g.fillRect(0, yH, SX.W, SX.H - yH + 1);
    for (let k = 0; k < 4; k++) { // miroitement de chaleur
      const y = yH + 1 + k * 2, x = (hs(k * 5.1) * SX.W + Math.sin(t * 3 + k) * 6) % SX.W;
      g.fillStyle = 'rgba(255,244,214,0.5)'; g.fillRect(x, y, 26 + k * 6, 1); g.fillRect((x + 150) % SX.W, y + 1, 18, 1);
    }
    return yH;
  }

  // Cigales : petits trilles qui scintillent près des pins proches.
  function cigales(g, cam, t, units) {
    for (const u of units) for (const p of u.props || []) {
      if (!p.ombres || p.c[1] < 4.5) continue;
      const d = Math.hypot(p.c[0] - cam.pos[0], p.c[2] - cam.pos[2]);
      if (d > 30) continue;
      const q = P.project([p.c[0], p.c[1] * 1.15, p.c[2]], cam);
      if (!q || q[0] < 0 || q[0] > SX.W || q[1] < 0 || q[1] > SX.H) continue;
      const on = Math.sin(t * 9 + p.c[0]) > -0.2;
      if (!on) continue;
      g.fillStyle = 'rgba(255,240,190,0.85)';
      for (let k = 0; k < 3; k++) { const x = q[0] + 6 + k * 2, y = q[1] - 2 + (k % 2) * 2 + Math.sin(t * 40 + k) * 0.6; g.fillRect(x, y, 1, 1.5 + (k % 2)); }
    }
  }

  // Dessine le campus vu de cam : ciel et lointains, sol en trois calques, ombres, puis les volumes du lointain au proche.
  // o.acteurs : maillages des personnages, rendus comme une unité placée en o.centre ; o.ombres : leurs ombres (polygones au sol).
  // o.lod : distance en deçà de laquelle les façades sont détaillées.
  SX.envtDecor = (g, cam, t, o = {}) => {
    build();
    ciel(g, cam, t);
    for (const layer of SOLS) P.render(g, layer, cam, LUM);
    const dyn = [];
    for (const [k, [x, z, ry]] of [[-12, 9, 0.4], [-12, 9.6, 3], [16, 10, 1.4]].entries()) dyn.push({ mesh: P.transform(M.person(k * 3 + 50), { ry: ry + Math.PI, t: [x, 0, z] }), c: [x, 1, z] }); // étudiants qui discutent
    for (let k = 0; k < 3; k++) { // passants sur les allées
      const u = ((t * 0.08 + k * 0.33) % 1), x = k === 1 ? -36 : k ? 30 - u * 40 : 36, z = k === 1 ? 6 + u * 21 : k ? -7 : 25 - u * 18;
      dyn.push({ mesh: P.transform(M.person(k + 70, { walk: t * 7 + k }), { ry: k === 2 ? -Math.PI / 2 : k ? 0 : Math.PI, t: [x, 0, z] }), c: [x, 1, z] });
    }
    const pre = PL.pre, betes = SX.envtBetes(t).map((b, k) => bete(b.k, b.x, b.z, b.ry, t, k));
    const units = UNITS.concat([{ c: [pre.x0 + 25, 0.6, pre.z0 + 30], layers: [betes.map((b) => b.mesh)], ombres: betes.flatMap((b) => b.ombres) }],
      dyn.map((d) => ({ c: d.c, layers: [[d.mesh]], ombres: [ombreBoite(d.c[0] - 0.2, d.c[2] - 0.2, d.c[0] + 0.2, d.c[2] + 0.2, 1.6)] })));
    const fl = units.flatMap((u) => u.ombres || []);
    for (const [x, z] of [[-10, 13], [10, 13]]) { const d = drapeau(x, z, t); units.push({ c: d.c, layers: [[d.mesh]], ombres: [] }); fl.push(...d.ombres); }
    peindreOmbres(g, cam, fl.concat(o.ombres || []));
    if (o.acteurs) units.push({ c: o.centre, layers: [o.acteurs], ombres: [] });
    const lod = o.lod || 48, dist = (c) => Math.hypot(c[0] - cam.pos[0], c[1] - cam.pos[1], c[2] - cam.pos[2]);
    units.sort((a, b) => dist(b.c) - dist(a.c));
    for (const u of units) for (const l of u.layers) {
      const ms = l.map((m) => (m.near ? (dist(m.c) < lod ? m.near : m.far) : m)).filter((m) => m.faces.length);
      if (ms.length) P.render(g, ms, cam, LUM);
    }
    cigales(g, cam, t, units);
    // lumière dorée de fin d'après-midi
    g.fillStyle = 'rgba(255,170,70,0.12)'; g.fillRect(0, 0, SX.W, SX.H);
    g.fillStyle = 'rgba(255,226,150,0.035)';
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-20 + k * 70, -10); g.lineTo(30 + k * 70, -10); g.lineTo(150 + k * 90, SX.H + 10); g.lineTo(90 + k * 90, SX.H + 10); g.closePath(); g.fill(); }
  };
})(globalThis.SX);
