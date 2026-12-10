// Plan 0 bis — Survol des toits (4 s) : à l'aube, sous la pluie, une mer de toits de Paris à perte de vue.
// Huit plans en parallaxe, du plus lointain au plus proche : combles en zinc, souches de cheminées à mitrons,
// lucarnes, quelques fenêtres encore allumées ; chaque plan est d'autant plus noyé dans la brume qu'il est loin.
// La tour Eiffel, voilée, scintille. Le drone glisse au-dessus des toits, puis plonge vers la rue à la fin.
(function (SX) {
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
  const BRUME = SX.TOITS_BRUME = '#8a9099';
  const N = 8, HORIZON = 64;

  // Plans, du plus lointain (0) au plus proche (N − 1) : échelle, ligne de base, couleurs voilées par la brume.
  SX.toitsCouches = () => [...Array(N).keys()].map((k) => {
    const near = k / (N - 1), fog = 0.88 * Math.pow(1 - near, 1.3);
    return {
      s: 0.2 + 2.6 * Math.pow(near, 1.8), y: HORIZON + 3 + (SX.H - HORIZON + 2) * Math.pow(near, 1.35), seed: 17 * k + 3, near, // y : niveau de la rue
      zinc: mix('#56616d', BRUME, fog), zincClair: mix('#7b8794', BRUME, fog), pierre: mix('#9a8f7c', BRUME, fog),
      brique: mix('#7d6a5e', BRUME, fog), mitron: mix('#8f6a55', BRUME, fog), vitre: mix('#2a3038', BRUME, fog), // briques et mitrons : teintes sourdes
      lit: mix('#ffcf7a', BRUME, fog * 0.6),
    };
  });

  // Rangée d'immeubles d'un plan : largeurs très variées (de 2 à 7 travées), 3 à 5 étages sur un rez-de-chaussée,
  // tous posés sur la même rue (ground). Les étages font 3,4 unités, le rez-de-chaussée 4 (× échelle du plan).
  SX.toitsRangee = (L, scroll) => {
    const s = L.s, ground = L.y, row = [];
    let i = Math.floor(scroll / (14 * s)) - 3, x = i * 14 * s - scroll;
    while (x < SX.W + 10) {
      const r = (k) => SX.hash(L.seed * 101 + i * 7.13 + k * 1.91);
      const bays = 2 + Math.floor(r(1) * 6), w = (bays * 2.8 + 1.4) * s, floors = r(2) < 0.7 ? 5 : r(2) < 0.9 ? 4 : 3;
      const q = r(13), toit = q < 0.42 ? 'mansarde' : q < 0.62 ? 'brise' : q < 0.8 ? 'attique' : q < 0.9 ? 'pavillon' : 'dome';
      const cheminees = r(3) < 0.45 ? 1 : r(3) < 0.53 ? 2 : 0; // discrètes : une souche pour deux immeubles environ
      row.push({ x, w, bays, floors, ground, top: ground - (4 + floors * 3.4) * s, r, toit, cheminees });
      x += w; i++;
    }
    return row;
  };

  // Un plan : façades (rez-de-chaussée commercial, étages, balcons filants aux 2e et 5e), comble mansardé en zinc,
  // lucarnes, souches de cheminées à mitrons ; la rue en dessous, dans l'ombre.
  function couche(g, L, scroll, dy) {
    const s = L.s;
    g.save(); g.translate(0, dy * s);
    const row = SX.toitsRangee(L, scroll);
    g.fillStyle = L.vitre; g.fillRect(-10, row[0].ground, SX.W + 20, SX.H * 2); // la rue
    for (const { x, w, bays, floors, ground, top, r, toit, cheminees } of row) {
      g.fillStyle = L.pierre; g.fillRect(x, top, w + 0.5, ground - top);
      g.fillStyle = mix(L.pierre, '#000000', 0.12); g.fillRect(x + w - Math.max(0.5, 0.25 * s), top, Math.max(0.5, 0.25 * s), ground - top); // mur mitoyen
      if (L.near > 0.3) {
        for (let b = 0; b < bays; b++) {
          const wx = x + (1.2 + b * 2.8) * s;
          for (let f = 0; f < floors; f++) {
            const wy = top + (0.9 + f * 3.4) * s, on = SX.hash(wx * 0.37 + f * 1.7 + L.seed) < 0.08;
            g.fillStyle = on ? L.lit : L.vitre; g.fillRect(wx, wy, Math.max(1, 1.2 * s), Math.max(1, 2.1 * s));
          }
          g.fillStyle = SX.hash(wx + L.seed) < 0.25 ? L.lit : L.vitre; g.fillRect(wx - 0.3 * s, ground - 3.2 * s, 1.8 * s, 3.2 * s); // boutiques
        }
        g.fillStyle = mix(L.vitre, '#000000', 0.3); // balcons filants (2e et dernier étage)
        for (const f of [1, floors - 1]) g.fillRect(x + 0.4 * s, top + (3.1 + f * 3.4) * s, w - 0.8 * s, Math.max(1, 0.35 * s));
      }
      // corniche, puis le comble selon sa forme
      g.fillStyle = L.zincClair; g.fillRect(x - 0.3 * s, top - 0.6 * s, w + 0.6 * s, 0.8 * s);
      const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
      let m = (5 + 2.5 * r(12)) * s, ins = (1.8 + 1.2 * r(14)) * s; // hauteur et pente du comble varient
      if (toit === 'brise') { // brisis raide, terrasson à faible pente
        ins = 0.7 * s; m = 8 * s;
        poly([[x, top - 0.5 * s], [x + ins, top - 5.5 * s], [x + w - ins, top - 5.5 * s], [x + w, top - 0.5 * s]], L.zinc);
        poly([[x + ins, top - 5.5 * s], [x + w * 0.3, top - m], [x + w * 0.7, top - m], [x + w - ins, top - 5.5 * s]], mix(L.zinc, '#000000', 0.25));
        g.fillStyle = L.zincClair; g.fillRect(x + ins, top - 5.6 * s, w - 2 * ins, Math.max(1, 0.3 * s)); m = 5.5 * s;
      } else if (toit === 'attique') { // étage en retrait, terrasse et garde-corps
        g.fillStyle = L.pierre; g.fillRect(x + 1.5 * s, top - 3.4 * s, w - 3 * s, 3 * s);
        g.fillStyle = mix(L.vitre, '#000000', 0.3); g.fillRect(x, top - 1.3 * s, w, Math.max(1, 0.3 * s));
        for (let b = 0; b < bays; b++) { g.fillStyle = SX.hash(b + x + L.seed) < 0.1 ? L.lit : L.vitre; g.fillRect(x + (1.2 + b * 2.8) * s, top - 2.9 * s, Math.max(1, 1.2 * s), Math.max(1, 1.9 * s)); }
        poly([[x + 1.2 * s, top - 3.4 * s], [x + 2.6 * s, top - 5.2 * s], [x + w - 2.6 * s, top - 5.2 * s], [x + w - 1.2 * s, top - 3.4 * s]], L.zinc);
        m = 5.2 * s; ins = w; // pas de lucarnes
      } else if (toit === 'pavillon') { // toit en pointe, épi de faîtage
        m = Math.min(w * 0.45, 9 * s);
        poly([[x, top - 0.5 * s], [x + w / 2, top - m], [x + w, top - 0.5 * s]], L.zinc);
        g.fillStyle = L.zincClair; g.fillRect(x + w / 2 - 0.15 * s, top - m - 1.6 * s, Math.max(1, 0.3 * s), 1.6 * s);
        m *= 0.55; ins = w * 0.3;
      } else if (toit === 'dome') { // dôme d'angle à lanternon
        poly([[x, top - 0.5 * s], [x + ins, top - m], [x + w - ins, top - m], [x + w, top - 0.5 * s]], L.zinc);
        const cx = x + w / 2, rx = Math.min(w * 0.3, 4.5 * s);
        g.fillStyle = L.zincClair; g.beginPath(); g.ellipse ? g.ellipse(cx, top - m, rx, rx * 1.1, 0, Math.PI, 0) : g.arc(cx, top - m, rx, Math.PI, 0); g.fill();
        g.fillStyle = L.pierre; g.fillRect(cx - 0.7 * s, top - m - rx * 1.1 - 1.8 * s, 1.4 * s, 1.8 * s);
        g.fillStyle = L.zinc; g.fillRect(cx - 0.9 * s, top - m - rx * 1.1 - 2.3 * s, 1.8 * s, 0.6 * s);
      } else poly([[x, top - 0.5 * s], [x + ins, top - m], [x + w - ins, top - m], [x + w, top - 0.5 * s]], L.zinc); // mansarde
      if (toit !== 'pavillon') { g.fillStyle = L.zincClair; g.fillRect(x + ins, top - m, Math.max(0, w - 2 * ins), Math.max(1, 0.5 * s)); }
      for (let lx = x + ins + 1.2 * s; lx < x + w - ins - 2 * s; lx += 2.8 * s) { // lucarnes, alignées sur les travées
        g.fillStyle = L.pierre; g.fillRect(lx, top - Math.min(m, 6 * s) * 0.62, 1.8 * s, 2.4 * s);
        g.fillStyle = SX.hash(lx * 0.51 + L.seed) < 0.12 ? L.lit : L.vitre; g.fillRect(lx + 0.45 * s, top - Math.min(m, 6 * s) * 0.5, 0.9 * s, 1.4 * s);
      }
      for (let c = 0; c < cheminees; c++) { // souches de cheminées à mitrons, petites
        const cx = x + w * (0.15 + 0.6 * r(4 + c)), cw = (1.4 + 0.8 * r(6 + c)) * s, ch = (1.4 + 1.0 * r(8 + c)) * s;
        g.fillStyle = L.brique; g.fillRect(cx, top - m - ch, cw, ch + 0.5);
        g.fillStyle = L.mitron; for (let p = cx + 0.3 * s; p < cx + cw - 0.4 * s; p += 0.8 * s) g.fillRect(p, top - m - ch - 0.9 * s, Math.max(1, 0.45 * s), 0.9 * s);
      }
    }
    g.restore();
  }

  // Points lumineux de la tour Eiffel, en coordonnées de la tour : u (hauteur, 0 → 1), v (−1 → 1, largeur relative).
  SX.eiffelScintille = (t) => {
    const k = Math.floor(t * 10);
    return [...Array(14).keys()].map((i) => [SX.hash(k * 3.7 + i * 11.3) * 0.92, SX.hash(k * 5.1 + i * 2.9) * 2 - 1])
      .filter((_, i) => SX.hash(k * 1.3 + i * 0.77) < 0.6);
  };
  const half = (h, u) => 0.19 * h * Math.exp(-3.3 * u) + 0.4;
  function eiffel(g, x, y, h, c, t) {
    g.fillStyle = c;
    for (let k = 0; k < h; k++) {
      const u = k / h, hw = half(h, u), arch = u < 0.15 ? 0.11 * h * (1 - (u / 0.15) ** 2) : 0;
      if (arch > 0.5) { g.fillRect(x - hw, y - k, hw - arch, 1); g.fillRect(x + arch, y - k, hw - arch, 1); } else g.fillRect(x - hw, y - k, hw * 2, 1);
    }
    for (const [u, w] of [[0.18, 0.13], [0.37, 0.075]]) g.fillRect(x - w * h, y - u * h - 1, 2 * w * h, 2);
    g.fillRect(x - 0.5, y - h - 4, 1, 4);
    g.fillStyle = '#fff6dc'; // scintillement
    for (const [u, v] of SX.eiffelScintille(t)) g.fillRect(Math.round(x + v * half(h, u) * 0.8), Math.round(y - u * h), 1, 1);
    if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#ffd27a'; g.fillRect(x - 0.5, y - h - 5, 1.5, 1.5); } // feu du sommet
  }

  SX.defineScene({
    id: 'toits', order: 0.5, duration: 4,
    draw(g, t, api) {
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, HORIZON + 10) : null;
      if (sky) { sky.addColorStop(0, '#3b4350'); sky.addColorStop(1, BRUME); g.fillStyle = sky; } else g.fillStyle = '#5b626c';
      g.fillRect(0, 0, SX.W, SX.H);
      const dive = ease((t - 3) / 1); // plongée vers la rue à la fin
      SX.toitsCouches().forEach((c, k) => {
        couche(g, c, t * 9 * c.s + 40 * c.s, -10 * (1 - c.near) * dive - 40 * dive);
        if (k === 1) eiffel(g, 214 - t * 9 * 0.5, c.y - 5, 60, mix('#2e3440', BRUME, 0.45), t);
        g.fillStyle = 'rgba(138,144,153,0.10)'; g.fillRect(0, 0, SX.W, SX.H); // voile de brume entre les plans
      });
      SX.rain(g, t, 110);
      g.fillStyle = 'rgba(20,28,40,0.2)'; g.fillRect(0, 0, SX.W, SX.H);
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
