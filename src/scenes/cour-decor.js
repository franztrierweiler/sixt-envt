// Cour d'honneur de Janson (d'après des photos, référence seulement) : trois façades en pierre de trois niveaux,
// toits mansardés en zinc à lucarnes et cheminées, rez-de-chaussée à portes-fenêtres cintrées, pelouses carrées,
// allées de gravier, buis en boule, bassin et jet d'eau, deux magnolias, lampadaires à globes, bancs verts.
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
    for (const sd of [-1, 1]) for (const u of [0.14, 0.37, 0.6, 0.83]) for (const [r, [v0, v1]] of ROWS.entries()) {
      const [x, y0] = wing(sd, u, v0), [, y1] = wing(sd, u, v1), w = 5 + 7 * u;
      out.push([x - w / 2, y0, w, y1 - y0, r === 2]);
    }
    return out;
  })();
  const ORDER = WINDOWS.map((_, i) => i).sort((a, b) => SX.hash(a * 7.31 + 2) - SX.hash(b * 7.31 + 2)); // ordre d'allumage fixe
  SX.courFenetres = () => WINDOWS.length;
  SX.courFenetre = (i) => WINDOWS[i];

  const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };

  SX.cour = function (g, t, o = {}) {
    const s = ((o.season || 0) % 4 + 4) % 4, night = o.night || 0, lit = o.litWindows || 0;
    const winter = Math.max(0, 1 - Math.abs(s - 1.4) * 1.6); // neige surtout en hiver
    // ciel
    g.fillStyle = mix(season(s, ['#cdb99a', '#c3ccd6', '#a9cdea', '#86c3ee']), '#121831', night); g.fillRect(0, 0, SX.W, SX.H);
    if (night > 0.6) for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${(night - 0.6) * 2 * (0.4 + 0.6 * SX.hash(i + Math.floor(t * 2) * 0.01))})`; g.fillRect(SX.hash(i * 3.3) * SX.W, SX.hash(i * 5.1) * 40, 0.8, 0.8); }
    const stone = mix('#d9c9a8', '#3b3d4c', night * 0.7), stoneD = mix('#c4b391', '#2f3140', night * 0.7);
    const zinc = mix(mix('#7d8794', '#f2f4f6', winter * 0.8), '#252a36', night * 0.6);
    const glass = mix('#5d6d78', '#1d2230', night);
    // toits : façade du fond, puis ailes
    poly(g, [[BX0 - 2, TOP], [BX0 + 8, TOP - 16], [BX1 - 8, TOP - 16], [BX1 + 2, TOP]], zinc);
    for (const sd of [-1, 1]) { const a = wing(sd, 0, 0), b = wing(sd, 1, 0); poly(g, [a, [a[0], a[1] - 16], [b[0], b[1] - 30], b], mix(zinc, '#000000', 0.12)); }
    for (let k = 0; k < 6; k++) { const x = BX0 + 16 + k * 25; g.fillStyle = stone; g.fillRect(x, TOP - 11, 6, 9); g.fillStyle = glass; g.fillRect(x + 1.5, TOP - 9, 3, 5); } // lucarnes
    for (const x of [BX0 + 30, BX1 - 36]) { g.fillStyle = mix('#9a7a62', '#2a2a30', night * 0.6); g.fillRect(x, TOP - 24, 7, 9); } // cheminées
    // façades
    poly(g, [[BX0, TOP], [BX1, TOP], [BX1, GROUND], [BX0, GROUND]], stone);
    for (const sd of [-1, 1]) poly(g, [wing(sd, 0, 0), wing(sd, 1, 0), wing(sd, 1, 1), wing(sd, 0, 1)], stoneD);
    g.fillStyle = mix(stone, '#ffffff', 0.25); g.fillRect(BX0, TOP - 2, BX1 - BX0, 2); g.fillRect(BX0, TOP + (GROUND - TOP) * 0.66, BX1 - BX0, 1.5); // corniche, bandeau
    // fenêtres
    const nLit = Math.round(WINDOWS.length * lit), on = new Set(ORDER.slice(0, nLit));
    if (o.sixtine !== undefined) on.add(o.sixtine);
    WINDOWS.forEach(([x, y, w, h, arc], i) => {
      g.fillStyle = on.has(i) ? LIT : glass; g.fillRect(x, y, w, h);
      g.fillStyle = mix(stone, '#ffffff', 0.35); g.fillRect(x + w / 2 - 0.3, y, 0.6, h); // meneau
      if (arc) { g.fillStyle = stone; g.beginPath(); g.moveTo(x - 0.5, y); g.lineTo(x + w / 2, y - 0.5); g.lineTo(x + w + 0.5, y); g.lineTo(x + w + 0.5, y + w * 0.3); g.lineTo(x + w / 2, y + 0.4); g.lineTo(x - 0.5, y + w * 0.3); g.closePath(); g.fill(); }
    });
    if (o.sixtine !== undefined) { // Sixtine à sa fenêtre, penchée sur ses cours
      const [x, y, w, h] = WINDOWS[o.sixtine];
      g.fillStyle = '#3a2216'; g.fillRect(x + w * 0.25, y + h * 0.35, w * 0.5, h * 0.4);
      g.fillStyle = '#f1cdb8'; g.fillRect(x + w * 0.32, y + h * 0.42, w * 0.36, h * 0.2);
      g.fillStyle = '#f4f4f0'; g.fillRect(x + w * 0.2, y + h * 0.72, w * 0.6, h * 0.28);
    }
    // cour : gravier, pelouses, allées
    const gravel = mix(mix('#d8cfbf', '#f4f6f8', winter), '#2a2c36', night * 0.7);
    poly(g, [[BX0, GROUND], [BX1, GROUND], [SX.W + 40, SX.H], [-40, SX.H]], gravel);
    const lawn = mix(mix(season(s, ['#7d8a3a', '#9aa58a', '#6fae4a', '#5a9a3a']), '#f2f5f7', winter * 0.9), '#16221a', night * 0.7);
    for (const [a, b] of [[0.08, 0.42], [0.58, 0.92]]) for (const [c, d] of [[0.1, 0.45], [0.55, 0.95]]) {
      const P = (u, v) => { const y = GROUND + (SX.H - GROUND) * v, half = (BX1 - BX0) / 2 + (SX.W / 2 + 40 - (BX1 - BX0) / 2) * v; return [SX.W / 2 + (u * 2 - 1) * half, y]; };
      poly(g, [P(a, c), P(b, c), P(b, d), P(a, d)], lawn);
    }
    // bassin et jet d'eau
    const water = mix('#6fa8c8', '#1a2a40', night * 0.7);
    g.fillStyle = mix(stone, '#000000', 0.1); g.beginPath(); g.ellipse ? g.ellipse(160, 142, 22, 6, 0, 0, Math.PI * 2) : g.arc(160, 142, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = water; g.beginPath(); g.ellipse ? g.ellipse(160, 142, 19, 4.6, 0, 0, Math.PI * 2) : g.arc(160, 142, 10, 0, Math.PI * 2); g.fill();
    if (winter < 0.6) for (let k = 0; k < 14; k++) { const u = (t * 1.5 + k / 14) % 1; g.fillStyle = `rgba(220,240,255,${0.8 - u * 0.6})`; g.fillRect(160 + (k % 2 ? 1 : -1) * u * 4, 142 - 18 * Math.sin(u * Math.PI), 0.8, 1.6); }
    // buis en boule
    const buis = mix(mix('#3e6a34', '#e8eef0', winter * 0.6), '#0f1a12', night * 0.7);
    for (const x of [96, 124, 196, 224]) for (const y of [118, 128]) { g.fillStyle = buis; g.beginPath(); g.arc(x + (y - 118) * (x < 160 ? -1.5 : 1.5), y, 2.4 + (y - 118) * 0.12, 0, Math.PI * 2); g.fill(); }
    // magnolias (fleurs au printemps, roux en automne, nus et enneigés en hiver)
    for (const x of [64, 256]) {
      g.fillStyle = mix('#4a3324', '#151015', night * 0.6); g.fillRect(x - 1.2, 112, 2.4, 22);
      const foliage = season(s, ['#c0662a', '#6a5040', '#f6d6e0', '#3f7a34']), dens = s >= 0.75 && s < 1.75 ? 0.35 : 1;
      for (let k = 0; k < 26; k++) { if (SX.hash(k * 1.9 + x) > dens) continue; g.fillStyle = mix(k % 3 ? foliage : mix(foliage, '#ffffff', 0.2), '#101418', night * 0.6); g.beginPath(); g.arc(x + (SX.hash(k * 2.3 + x) - 0.5) * 28, 100 + (SX.hash(k * 4.1 + x) - 0.5) * 22, 3.2, 0, Math.PI * 2); g.fill(); }
    }
    // lampadaires à globes (allumés la nuit), bancs verts
    for (const x of [124, 196]) {
      g.fillStyle = '#20262a'; g.fillRect(x - 0.6, 108, 1.2, 20);
      g.fillStyle = night > 0.4 ? '#fff2c8' : mix('#e8e8e8', '#20262a', night); g.beginPath(); g.arc(x, 107, 2.4, 0, Math.PI * 2); g.fill();
      if (night > 0.4) { g.fillStyle = `rgba(255,236,180,${0.25 * night})`; g.beginPath(); g.arc(x, 107, 9, 0, Math.PI * 2); g.fill(); }
    }
    for (const x of [100, 212]) { g.fillStyle = mix('#3d6b3a', '#102010', night * 0.6); g.fillRect(x, 150, 14, 2); g.fillRect(x, 146, 14, 1.2); g.fillRect(x + 1, 152, 1, 3); g.fillRect(x + 12, 152, 1, 3); }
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
