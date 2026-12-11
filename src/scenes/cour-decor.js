// Cour d'honneur de Janson (d'après des photos, référence seulement) : trois façades en pierre de trois niveaux,
// toits mansardés d'ardoise à lucarnes à fronton et souches de cheminée, pavillons d'angle à chaînages de brique,, rez-de-chaussée à portes-fenêtres cintrées et médaillons, terrasse à balustrade, jardinières de géraniums, pelouses carrées,
// allées de gravier, rangées de buis en boule, bassin rectangulaire et jet d'eau, pots de terre cuite, marronniers, deux magnolias,
// lampadaires à trois globes, bancs verts.
// Vue frontale en 2,5D (façade du fond et deux ailes en perspective), dessinée en 2D : c'est léger, et chaque
// fenêtre est un seul rectangle, ce qui permet de compter celles qui sont allumées.
// o.season ∈ [0, 4) : 0 automne, 1 hiver, 2 printemps, 3 été (fondu entre deux saisons) ; o.night ∈ [0, 1] ;
// o.litWindows ∈ [0, 1] : part des fenêtres allumées, dans un ordre fixe ; o.sixtine : fenêtre où elle travaille.
(function (SX) {
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * Math.max(0, Math.min(1, k))).toString(16).padStart(2, '0')).join('');
  const season = (s, list) => { const i = Math.floor(s) % 4, k = s - Math.floor(s); return mix(list[i], list[(i + 1) % 4], k < 0.75 ? 0 : (k - 0.75) * 4); }; // fondu sur le dernier quart
  const LIT = '#ffd98a';

  // Géométrie : façade du fond (x 84 → 236), ailes en perspective (u = 0 au fond, 1 devant).
  const BX0 = 84, BX1 = 236, TOP = 50, GROUND = 112;
  const wing = (sd, u, v) => { // point (u, v) d'une aile ; v = 0 corniche, 1 sol
    const x = sd < 0 ? BX0 - 78 * u : BX1 + 78 * u, top = TOP - 40 * u, bot = GROUND + 52 * u;
    return [x, top + (bot - top) * v];
  };
  const ROWS = [[0.12, 0.34], [0.42, 0.63], [0.7, 1]]; // 2e étage, 1er étage, rez-de-chaussée (portes-fenêtres)

  // Toutes les fenêtres, chacune un rectangle [x, y, w, h, arcade].
  const WINDOWS = (() => {
    const out = [];
    for (let b = 0; b < 8; b++) for (const [r, [v0, v1]] of ROWS.entries()) {
      const x = BX0 + 7 + b * 18.6, y0 = TOP + (GROUND - TOP) * v0, y1 = TOP + (GROUND - TOP) * v1;
      out.push([x, y0, 8, (y1 - y0) * (r === 2 ? 0.92 : 1), r === 2]);
    }
    // ailes : chaque fenêtre est un quadrilatère pris dans le plan de l'aile (q : haut-fond, haut-avant, bas-avant,
    // bas-fond), ses bords haut et bas fuient vers le point de fuite ; [x, y, w, h] en donne l'encombrement.
    for (const sd of [-1, 1]) for (const u of [0.14, 0.37, 0.6, 0.83]) for (const [r, [v0, v1]] of ROWS.entries()) {
      const du = 0.032 + 0.045 * u, q = [wing(sd, u - du, v0), wing(sd, u + du, v0), wing(sd, u + du, v1), wing(sd, u - du, v1)];
      const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), win = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), r === 2];
      win.q = q; win.wing = { sd, u, du, v0, v1 }; out.push(win);
    }
    return out;
  })();
  const ORDER = WINDOWS.map((_, i) => i).sort((a, b) => SX.hash(a * 7.31 + 2) - SX.hash(b * 7.31 + 2)); // ordre d'allumage fixe
  SX.courFenetres = () => WINDOWS.length;
  SX.courFenetre = (i) => WINDOWS[i];

  const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0.2, r), 0, Math.PI * 2); g.fill(); };
  const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // Parterres (u de gauche à droite, v du fond vers l'avant) et point écran correspondant au sol de la cour.
  const PARTERRES = [[0.06, 0.4, 0.08, 0.44], [0.6, 0.94, 0.08, 0.44], [0.06, 0.4, 0.58, 0.95], [0.6, 0.94, 0.58, 0.95]];
  const solPt = (u, v) => { const y = GROUND + (SX.H - GROUND) * v, half = (BX1 - BX0) / 2 + (SX.W / 2 + 40 - (BX1 - BX0) / 2) * v; return [SX.W / 2 + (u * 2 - 1) * half, y]; };
  // Buis taillés en boule, en rangées au bord des parterres (comme sur les photos).
  const BUIS = (() => {
    const out = [];
    for (const [a, b, c, d] of PARTERRES) for (const v of [c + 0.03, d - 0.03]) for (let k = 0; k < 6; k++) out.push([a + 0.02 + (b - a - 0.04) * k / 5, v]);
    return out;
  })();
  SX.courBuis = () => BUIS;

  // Fenêtre d'une aile, tout entière dans le plan de l'aile : encadrement, verre (ou lumière), imposte cintrée au
  // rez-de-chaussée, dormants, meneau et petits bois, appui, jardinière ; chaque point passe par wing().
  function wingWindow(g, win, lit, c) {
    const { sd, u, du, v0, v1 } = win.wing, arc = win[4];
    const P = (uu, vv) => wing(sd, uu, vv), H = (uu) => GROUND - TOP + 92 * uu; // hauteur de l'aile en pixels à uu
    const quad = (ua, ub, va, vb, col) => poly(g, [P(ua, va), P(ub, va), P(ub, vb), P(ua, vb)], col);
    const line = (ua, va, ub, vb, col, lw) => { const a = P(ua, va), b = P(ub, vb); g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
    const e = 1.2 / H(u), eu = 0.012; // marge de l'encadrement
    const arcPts = (r) => { const dv = 78 * r / H(u); return [...Array(9).keys()].map((k) => P(u - r * Math.cos(k * Math.PI / 8), v0 - dv * Math.sin(k * Math.PI / 8))); };
    quad(u - du - eu, u + du + eu, v0 - e, v1 + e * 0.5, c.stoneL);
    if (arc) poly(g, arcPts(du + eu), c.stoneL);
    poly(g, win.q, lit ? LIT : c.glass);
    const lw = 0.25 + 0.35 * u;
    if (arc) {
      poly(g, arcPts(du), lit ? mix(LIT, '#ffffff', 0.15) : c.glass);
      for (let k = 1; k < 4; k++) { const a = k * Math.PI / 4, dv = 78 * du / H(u); line(u, v0, u - du * Math.cos(a), v0 - dv * Math.sin(a), c.frame, lw); }
      line(u - du, v0, u + du, v0, c.frame, lw);
    }
    line(u - du, v0, u - du, v1, c.frame, lw); line(u + du, v0, u + du, v1, c.frame, lw); line(u, v0, u, v1, c.frame, lw * 1.4); // dormants, meneau
    const n = arc ? 4 : 3;
    for (let k = 1; k < n; k++) { const v = v0 + (v1 - v0) * k / n; line(u - du, v, u + du, v, c.frame, lw); } // petits bois
    quad(u - du - eu, u + du + eu, v1, v1 + 1.1 / H(u), c.stoneL); // appui
    if (!arc && v0 > 0.38 && c.s > 1.7) { // jardinière de géraniums au 1er étage
      quad(u - du, u + du, v1 - 2 / H(u), v1, '#3e6a34');
      for (let k = 0; k < 4; k++) { const p = P(u - du + 2 * du * (k + 0.5) / 4, v1 - 2.4 / H(u)); circ(g, p[0], p[1], 0.6 + u * 0.7, '#d2342e'); }
    }
  }

  // Arbre 2D : ombre au sol, tronc évasé à reflet, ramure en fourches successives (seule visible en hiver), puis
  // houppier en touffes au bout des rameaux, en trois tons (ombre en bas à droite, vert, lumière en haut à gauche),
  // grain de feuillage, fleurs éventuelles. o : x, y (pied), h, w (largeur du houppier), leaf, dens (0 : nu),
  // seed, trunk, night, flowers.
  SX.arbre2D = function (g, o) {
    const { x, y, h, w, leaf, dens = 1, seed = 0, trunk = '#4a3324', night = 0, flowers } = o;
    const R = (k) => SX.hash(seed * 13.1 + k * 1.73), dk = (c) => mix(c, '#101418', night * 0.6), fx = w / (h * 0.9);
    poly(g, [...Array(12).keys()].map((k) => [x + w * 0.45 * Math.cos(k * Math.PI / 6), y + 2.2 * Math.sin(k * Math.PI / 6)]), 'rgba(0,0,0,0.18)'); // ombre
    const bw = Math.max(1.6, h * 0.07), tw = bw * 0.55, top = y - h * 0.42, lean = (R(1) - 0.5) * bw;
    poly(g, [[x - bw * 0.95, y], [x - bw / 2, y - 2], [x - tw / 2 + lean, top], [x + tw / 2 + lean, top], [x + bw / 2, y - 2], [x + bw * 0.95, y]], dk(trunk));
    poly(g, [[x - bw / 2 + 0.3, y - 2], [x - tw / 2 + lean + 0.2, top], [x - tw / 2 + lean + 0.2 + tw * 0.3, top], [x - bw / 2 + 0.3 + bw * 0.3, y - 2]], dk(mix(trunk, '#ffffff', 0.18))); // reflet
    const tips = [];
    const br = (x0, y0, a, len, wd, d, id) => {
      const x1 = x0 + Math.sin(a) * len * fx, y1 = y0 - Math.cos(a) * len;
      g.strokeStyle = dk(trunk); g.lineWidth = wd; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      if (d <= 1) tips.push([x1, y1]); // touffes aux rameaux et aux dernières fourches : houppier plein
      if (d === 0) return;
      const n = R(id * 7 + 3) > 0.6 ? 3 : 2;
      for (let i = 0; i < n; i++) br(x1, y1, a + (i - (n - 1) / 2) * 0.62 + (R(id * 5 + i) - 0.5) * 0.35, len * 0.72, wd * 0.66, d - 1, id * 4 + i + 1);
    };
    [-0.55, 0.05, 0.6].forEach((a, i) => br(x + lean, top + 1, a + (R(i + 9) - 0.5) * 0.2, h * 0.22, tw * 0.8, 3, i + 1)); // charpentières
    if (dens <= 0) return;
    const cx = x + lean, cy = y - h * 0.68, on = tips.filter((_, i) => R(i * 3.3 + 50) < dens), r = w * 0.13;
    for (let k = 0; k < 5; k++) if (R(k + 70) < dens + 0.2) on.unshift([cx + (R(k + 80) - 0.5) * w * 0.5, cy + (R(k + 90) - 0.5) * h * 0.2]); // cœur du houppier
    const dark = dk(mix(leaf, '#000000', 0.3)), mid = dk(leaf), light = dk(mix(leaf, '#ffffff', 0.2)), grain = dk(mix(leaf, '#ffffff', 0.35));
    for (const [tx, ty] of on) circ(g, tx + r * 0.25, ty + r * 0.3, r * 1.05, dark);
    for (const [tx, ty] of on) circ(g, tx, ty, r, mid);
    for (const [tx, ty] of on) circ(g, tx - r * 0.3, ty - r * 0.35, r * 0.55, light);
    on.forEach(([tx, ty], i) => { for (let k = 0; k < 3; k++) rect(g, tx + (R(i * 9 + k) - 0.5) * r * 1.6, ty + (R(i * 11 + k) - 0.5) * r * 1.4, 0.7, 0.6, k % 2 ? grain : dark); });
    if (flowers) on.forEach(([tx, ty], i) => { for (let k = 0; k < 2; k++) circ(g, tx + (R(i * 13 + k) - 0.5) * r * 1.4, ty + (R(i * 17 + k) - 0.5) * r, 0.7, dk(flowers)); });
  };

  SX.cour = function (g, t, o = {}) {
    const s = ((o.season || 0) % 4 + 4) % 4, night = o.night || 0, lit = o.litWindows || 0;
    const winter = Math.max(0, 1 - Math.abs(s - 1.4) * 1.6); // neige surtout en hiver
    const N = (c, k = 0.7) => mix(c, '#1b1e2c', night * k); // assombrit à la nuit tombée
    // ciel et nuages
    g.fillStyle = mix(season(s, ['#cdb99a', '#c3ccd6', '#a9cdea', '#86c3ee']), '#121831', night); g.fillRect(0, 0, SX.W, SX.H);
    if (night > 0.6) for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${(night - 0.6) * 2 * (0.4 + 0.6 * SX.hash(i + Math.floor(t * 2) * 0.01))})`; g.fillRect(SX.hash(i * 3.3) * SX.W, SX.hash(i * 5.1) * 40, 0.8, 0.8); }
    else for (let k = 0; k < 4; k++) { const x = ((SX.hash(k * 3.1) * 360 + t * 3) % 380) - 30, y = 8 + k * 7; for (let j = 0; j < 5; j++) circ(g, x + j * 5, y + Math.sin(j * 2) * 1.5, 4 + (j % 2) * 2, `rgba(255,255,255,${0.35 * (1 - night)})`); }
    const stone = N('#d9c9a8'), stoneD = N('#c4b391'), stoneL = N('#e8dcc2'), joint = N('#bfae8c');
    const slate = N(mix('#5d6673', '#eef1f4', winter * 0.8), 0.6), slateD = mix(slate, '#000000', 0.15);
    const frame = N('#f2efe6', 0.6), glass = mix('#5d6d78', '#1d2230', night), brick = N('#a8553a');
    // --- toits d'ardoise mansardés, lucarnes à fronton, souches de cheminée ---
    poly(g, [[BX0 - 2, TOP], [BX0 + 8, TOP - 16], [BX1 - 8, TOP - 16], [BX1 + 2, TOP]], slate);
    for (let y = TOP - 14; y < TOP; y += 3) rect(g, BX0 + 4, y, BX1 - BX0 - 8, 0.5, slateD); // rangs d'ardoises
    for (const sd of [-1, 1]) {
      const a = wing(sd, 0, 0), b = wing(sd, 1, 0);
      poly(g, [a, [a[0], a[1] - 16], [b[0], b[1] - 30], b], mix(slate, '#000000', 0.12));
      for (const u of [0.14, 0.37, 0.6, 0.83]) { // lucarnes des ailes
        const [x, y] = wing(sd, u, 0), w = 4 + 6 * u, h = 7 + 9 * u;
        rect(g, x - w / 2, y - h, w, h, stoneL); poly(g, [[x - w / 2 - 1, y - h], [x + w / 2 + 1, y - h], [x, y - h - w * 0.45]], stone);
        rect(g, x - w / 4, y - h * 0.8, w / 2, h * 0.6, glass); rect(g, x - 0.25, y - h * 0.8, 0.5, h * 0.6, frame);
      }
    }
    for (let b = 0; b < 8; b++) { // lucarnes de la façade du fond, une par travée
      const x = BX0 + 11 + b * 18.6;
      rect(g, x - 4, TOP - 12, 8, 10, stoneL); poly(g, [[x - 5, TOP - 12], [x + 5, TOP - 12], [x, TOP - 16]], stone);
      rect(g, x - 2.2, TOP - 10.5, 4.4, 7, glass); rect(g, x - 0.25, TOP - 10.5, 0.5, 7, frame); rect(g, x - 2.2, TOP - 7.5, 4.4, 0.4, frame);
      if (winter > 0.3) rect(g, x - 5, TOP - 13, 10, 1, '#f4f6f8');
    }
    for (const x of [BX0 + 4, BX0 + 62, BX1 - 66, BX1 - 10]) { // souches en pierre et brique, mitrons
      rect(g, x, TOP - 27, 7, 12, stoneD); for (let y = TOP - 25; y < TOP - 16; y += 3) rect(g, x, y, 7, 1.2, brick);
      rect(g, x - 0.5, TOP - 28, 8, 1.5, stoneL); for (const d of [1.2, 4.2]) rect(g, x + d, TOP - 31, 1.6, 3, N('#c8673d'));
    }
    // --- façades : pierre blonde, assises, bandeaux, corniche à denticules, chaînages ---
    poly(g, [[BX0, TOP], [BX1, TOP], [BX1, GROUND], [BX0, GROUND]], stone);
    for (const sd of [-1, 1]) poly(g, [wing(sd, 0, 0), wing(sd, 1, 0), wing(sd, 1, 1), wing(sd, 0, 1)], stoneD);
    for (let y = TOP + 4; y < GROUND; y += 4) rect(g, BX0, y, BX1 - BX0, 0.35, joint); // assises de pierre
    for (const sd of [-1, 1]) for (let v = 0.06; v < 1; v += 0.06) { const p = wing(sd, 0, v), q = wing(sd, 1, v); g.strokeStyle = joint; g.lineWidth = 0.3; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
    rect(g, BX0 - 1, TOP - 2, BX1 - BX0 + 2, 2.5, stoneL); for (let x = BX0; x < BX1; x += 2.5) rect(g, x, TOP + 0.5, 1.2, 1, joint); // corniche, denticules
    for (const v of [ROWS[1][0] - 0.04, ROWS[2][0] - 0.05]) rect(g, BX0, TOP + (GROUND - TOP) * v, BX1 - BX0, 1.4, stoneL); // bandeaux
    for (const sd of [-1, 1]) for (const v of [0, ROWS[1][0] - 0.04, ROWS[2][0] - 0.05]) { const p = wing(sd, 0, v), q = wing(sd, 1, v); poly(g, [p, q, [q[0], q[1] + 2.2], [p[0], p[1] + 1.2]], stoneL); }
    for (const x of [BX0, BX1 - 4]) for (let y = TOP; y < GROUND; y += 5) rect(g, x + ((y / 5) % 2 ? 0 : 0.8), y, 3.2, 4.2, stoneL); // chaînes d'angle
    for (const sd of [-1, 1]) for (let v = 0; v < 1; v += 0.07) { // pavillons d'angle : chaînage brique et pierre
      const [x, y] = wing(sd, 0.97, v), [, y2] = wing(sd, 0.97, v + 0.07), w = 7 + ((v / 0.07) % 2 ? 0 : 3);
      rect(g, sd < 0 ? x : x - w, y, w, (y2 - y) * 0.9, Math.round(v / 0.07) % 2 ? brick : stoneL);
    }
    for (const x of [BX0 + 36, BX1 - 38]) rect(g, x, TOP + 2, 1, GROUND - TOP - 4, N('#8a8270')); // descentes d'eau
    // --- fenêtres : encadrement, verre (ou lumière), menuiseries blanches ---
    const nLit = Math.round(WINDOWS.length * lit), on = new Set(ORDER.slice(0, nLit));
    if (o.sixtine !== undefined) on.add(o.sixtine);
    WINDOWS.forEach((win, i) => {
      const [x, y, w, h, arc] = win;
      if (win.q) return wingWindow(g, win, on.has(i), { stoneL, glass, frame, s });
      rect(g, x - 1, y - 1, w + 2, h + 1.5, stoneL); // encadrement de pierre
      if (arc) { poly(g, [...Array(9).keys()].map((k) => [x + w / 2 - (w / 2 + 1) * Math.cos(k * Math.PI / 8), y - (w / 2 + 1) * Math.sin(k * Math.PI / 8)]), stoneL); }
      rect(g, x, y, w, h, on.has(i) ? LIT : glass);
      if (arc) { // porte-fenêtre cintrée : imposte en demi-cercle, petits bois rayonnants, clé
        poly(g, [...Array(9).keys()].map((k) => [x + w / 2 - w / 2 * Math.cos(k * Math.PI / 8), y - w / 2 * Math.sin(k * Math.PI / 8)]), on.has(i) ? mix(LIT, '#ffffff', 0.15) : glass);
        g.strokeStyle = frame; g.lineWidth = 0.35; g.beginPath();
        for (let k = 1; k < 4; k++) { const a = k * Math.PI / 4; g.moveTo(x + w / 2, y); g.lineTo(x + w / 2 - w / 2 * Math.cos(a), y - w / 2 * Math.sin(a)); }
        g.stroke(); rect(g, x + w / 2 - 0.8, y - w / 2 - 1.6, 1.6, 2, stoneL); rect(g, x, y - 0.2, w, 0.5, frame);
      }
      rect(g, x, y, 0.4, h, frame); rect(g, x + w - 0.4, y, 0.4, h, frame); rect(g, x + w / 2 - 0.3, y, 0.6, h, frame); // dormants, meneau
      for (let k = 1; k < (arc ? 4 : 3); k++) rect(g, x, y + h * k / (arc ? 4 : 3), w, 0.35, frame); // petits bois
      rect(g, x - 1, y + h, w + 2, 0.9, stoneL); // appui
      if (!arc && WINDOWS[i][1] > TOP + (GROUND - TOP) * 0.38 && s > 1.7) { // jardinières de géraniums au 1er étage, belle saison
        rect(g, x - 0.5, y + h - 1.6, w + 1, 1.8, N('#3e6a34'));
        for (let k = 0; k < 4; k++) circ(g, x + w * (k + 0.5) / 4, y + h - 2, 0.75 + 0.15 * w / 8, N('#d2342e'));
      }
    });
    for (let b = 0; b < 7; b++) { const x = BX0 + 16 + b * 18.6, y = TOP + (GROUND - TOP) * 0.66; circ(g, x, y, 2.3, stoneL); circ(g, x, y, 1.5, N('#9aa3a8')); } // médaillons entre les arcades
    if (o.sixtine !== undefined) { // Sixtine à sa fenêtre, penchée sur ses cours
      const [x, y, w, h] = WINDOWS[o.sixtine];
      g.fillStyle = '#3a2216'; g.fillRect(x + w * 0.25, y + h * 0.35, w * 0.5, h * 0.4);
      g.fillStyle = '#f1cdb8'; g.fillRect(x + w * 0.32, y + h * 0.42, w * 0.36, h * 0.2);
      g.fillStyle = '#f4f4f0'; g.fillRect(x + w * 0.2, y + h * 0.72, w * 0.6, h * 0.28);
    }
    // --- terrasse au pied de la façade du fond : balustrade de pierre, perron ---
    rect(g, BX0, GROUND - 1, BX1 - BX0, 3, stoneD);
    rect(g, BX0, GROUND - 6, BX1 - BX0, 1.3, stoneL);
    for (let x = BX0 + 1; x < BX1 - 1; x += 2.2) if (Math.abs(x - 160) > 9) { rect(g, x, GROUND - 4.7, 1, 3.7, stoneL); rect(g, x + 0.2, GROUND - 3.6, 0.6, 1.4, joint); }
    for (let k = 0; k < 3; k++) rect(g, 151 - k * 1.5, GROUND + k * 1.2, 18 + k * 3, 1.2, k % 2 ? stoneD : stoneL); // marches
    // --- arbres du fond : grands marronniers entre les ailes ---
    const feuillage = (sp) => (s >= 0.8 && s < 1.8 ? 0 : s < 0.8 ? 0.75 : sp); // nus en hiver, clairsemés en automne
    for (const [x, sc, seed] of [[BX0 - 6, 1, 3], [BX1 + 8, 1.1, 7]])
      SX.arbre2D(g, { x, y: GROUND + 2, h: 56 * sc, w: 40 * sc, leaf: season(s, ['#b8742e', '#6d6255', '#5f9a3e', '#3f7a34']), dens: feuillage(1), seed, night: Math.min(1, night * 1.1) });
    // --- cour : gravier, pelouses en parterres, bordures, buis, bassin, jet d'eau ---
    const gravel = mix(mix('#d8cfbf', '#f4f6f8', winter), '#2a2c36', night * 0.7);
    poly(g, [[BX0, GROUND + 2], [BX1, GROUND + 2], [SX.W + 40, SX.H], [-40, SX.H]], gravel);
    for (let k = 0; k < 220; k++) { const p = solPt(SX.hash(k * 1.7), SX.hash(k * 2.3)); rect(g, p[0], p[1], 0.6, 0.5, mix(gravel, k % 2 ? '#ffffff' : '#8a8070', 0.35)); } // grains
    const lawn = mix(mix(season(s, ['#7d8a3a', '#9aa58a', '#6fae4a', '#5a9a3a']), '#f2f5f7', winter * 0.9), '#16221a', night * 0.7);
    for (const [a, b, c, d] of PARTERRES) {
      poly(g, [solPt(a - 0.01, c - 0.01), solPt(b + 0.01, c - 0.01), solPt(b + 0.01, d + 0.01), solPt(a - 0.01, d + 0.01)], mix(gravel, '#ffffff', 0.25)); // bordure claire
      poly(g, [solPt(a, c), solPt(b, c), solPt(b, d), solPt(a, d)], lawn);
      for (let k = 1; k < 6; k++) { const p = solPt(a, c + (d - c) * k / 6), q = solPt(b, c + (d - c) * k / 6); g.strokeStyle = mix(lawn, '#ffffff', 0.06); g.lineWidth = 0.6; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } // passages de tondeuse
    }
    const water = mix('#6fa8c8', '#1a2a40', night * 0.7), A = solPt(0.42, 0.34), B = solPt(0.58, 0.34), C = solPt(0.6, 0.56), D = solPt(0.4, 0.56);
    poly(g, [[A[0] - 2, A[1] - 1], [B[0] + 2, B[1] - 1], [C[0] + 2.5, C[1] + 1.5], [D[0] - 2.5, D[1] + 1.5]], stoneL); // margelle
    poly(g, [A, B, C, D], winter > 0.7 ? mix('#cfe2ee', '#1a2a40', night * 0.7) : water);
    for (let k = 0; k < 5; k++) { const y = A[1] + (D[1] - A[1]) * (k + 0.5) / 5, x0 = A[0] + (D[0] - A[0]) * (k + 0.5) / 5; rect(g, x0 + 3 + ((t * 6 + k * 7) % 20), y, 4, 0.4, 'rgba(255,255,255,0.35)'); } // reflets
    const jx = (A[0] + B[0]) / 2, jy = (A[1] + D[1]) / 2;
    if (winter < 0.6) for (let k = 0; k < 26; k++) { const u = (t * 1.4 + k / 26) % 1, side = (k % 3) - 1; g.fillStyle = `rgba(225,242,255,${0.85 - u * 0.65})`; g.fillRect(jx + side * u * 5, jy - 22 * Math.sin(Math.min(1, u * 1.2) * Math.PI * 0.95), 0.8, 1.6); }
    // pots de terre cuite aux angles du bassin et devant la terrasse
    for (const [u, v] of [[0.38, 0.32], [0.62, 0.32], [0.38, 0.58], [0.62, 0.58], [0.3, 0.02], [0.7, 0.02]]) {
      const p = solPt(u, v), sc = 1 + v * 1.4;
      poly(g, [[p[0] - 2 * sc, p[1] - 3.5 * sc], [p[0] + 2 * sc, p[1] - 3.5 * sc], [p[0] + 1.4 * sc, p[1]], [p[0] - 1.4 * sc, p[1]]], N('#c06a3a'));
      circ(g, p[0], p[1] - 4.5 * sc, 1.8 * sc, N(s > 1.7 ? '#4f8a3a' : '#6a6a50'));
    }
    // buis taillés en boule (ombre portée, volume, reflet)
    const buis = mix(mix('#3e6a34', '#e8eef0', winter * 0.6), '#0f1a12', night * 0.7);
    for (const [u, v] of BUIS) {
      const p = solPt(u, v), r = 1.6 + v * 2.6;
      circ(g, p[0] + r * 0.4, p[1] + r * 0.2, r * 0.9, 'rgba(0,0,0,0.18)');
      circ(g, p[0], p[1] - r * 0.8, r, buis); circ(g, p[0] - r * 0.3, p[1] - r * 1.1, r * 0.45, mix(buis, '#ffffff', 0.18));
    }
    // magnolias au premier plan (fleurs au printemps, roux en automne, nus et enneigés en hiver)
    for (const [x, seed] of [[64, 11], [256, 17]]) {
      const spring = s >= 1.75 && s < 2.75;
      SX.arbre2D(g, { x, y: 134, h: 44, w: 34, leaf: season(s, ['#c0662a', '#6a5040', '#f2c6d4', '#3f7a34']), dens: feuillage(1), seed, trunk: '#5a3e2c', night, flowers: spring ? '#ffffff' : undefined });
    }
    // lampadaires à trois globes (allumés la nuit), bancs verts à dossier, corbeilles
    for (const x of [124, 196]) {
      rect(g, x - 0.7, 104, 1.4, 24, '#20262a'); rect(g, x - 1.6, 126, 3.2, 2, '#20262a'); rect(g, x - 5, 105, 10, 0.8, '#20262a');
      for (const dx of [-5, 0, 5]) {
        circ(g, x + dx, dx ? 103.5 : 101, 2.2, night > 0.4 ? '#fff2c8' : mix('#eeeeea', '#20262a', night));
        if (night > 0.4) circ(g, x + dx, dx ? 103.5 : 101, 8, `rgba(255,236,180,${0.18 * night})`);
      }
    }
    const bench = N('#3d6b3a', 0.6);
    for (const x of [100, 206]) { rect(g, x, 145, 16, 1.2, bench); rect(g, x, 147.5, 16, 1.2, bench); rect(g, x, 150, 16, 2, bench); rect(g, x + 1, 152, 1.2, 4, '#20262a'); rect(g, x + 13.8, 152, 1.2, 4, '#20262a'); }
    for (const x of [84, 236]) { rect(g, x, 141, 4, 6, N('#2f6b3a', 0.6)); rect(g, x - 0.4, 140.5, 4.8, 1, N('#24502c', 0.6)); }
    // feuilles mortes (automne) ou neige (hiver) qui tombent
    const fall = s < 0.9 ? 1 - s / 0.9 : 0;
    for (let k = 0; k < 40; k++) {
      const u = (t * (0.15 + 0.1 * SX.hash(k)) + SX.hash(k * 2.7)) % 1, x = SX.hash(k * 5.9) * SX.W + Math.sin(t * 2 + k) * 6, y = u * SX.H;
      if (SX.hash(k * 1.3) < winter) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x, y, 1.2, 1.2); }
      else if (SX.hash(k * 1.7) < fall) { g.fillStyle = k % 2 ? '#c0662a' : '#d9a03a'; g.fillRect(x, y, 2, 1.2); }
    }
    return WINDOWS[o.sixtine !== undefined ? o.sixtine : 0];
  };
})(globalThis.SX);
