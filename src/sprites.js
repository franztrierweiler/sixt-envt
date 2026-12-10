// Sprites dessinés d'après les photos (Sixtine, Bridget, Bébé-chat, Nash) et petits éléments partagés.
globalThis.SX = globalThis.SX || {};
(function (SX) {
  // Complète les lignes d'une carte à la même largeur.
  const pad = (rows) => { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w, '.')); };

  SX.pal = {
    H: '#3a2216', h: '#5c3926', S: '#f1cdb8', s: '#d9a991', E: '#2e1e16', M: '#c4626a',
    W: '#f4f4f0', w: '#c9cfd8', J: '#47648f', j: '#2f4569', F: '#ffffff', f: '#b9b9b9',
    K: '#1d1b20', k: '#3a3640', G: '#8d929b', g: '#6b7079', N: '#2d3b54', n: '#1f2a3d', O: '#e0812c',
  };

  // Sixtine : cheveux châtain foncé longs et lisses, chemise blanche, jean large, baskets blanches.
  const SIXTINE = pad([
    '.....HHHHHH.....', '....HHhhHHHH....', '...HHhHHHHHHH...', '...HHSSSSSSHH...',
    '..HHSSSSSSSSHH..', '..HHSESSSSESHH..', '..HHSSSSSSSSHH..', '..HHSSSssSSSHH..',
    '..HHHSSMMSSHHH..', '..HHH.SSSS.HHH..', '..HHHWWSSWWHHH..', '..HHWWWWWWWWHH..',
    '..HHWWWWWWWWHH..', '..HWWWWWWWWWWH..', '..WWwWWWWWWwWW..', '..WWwWWWWWWwWW..',
    '..WWwWWWWWWwWW..', '..SS.WWWWWW.SS..', '....JJJJJJJJ....', '....JJJJJJJJ....',
    '....JJJ..JJJ....', '....JJJ..JJJ....', '...JJJJ..JJJJ...', '...JJJJ..JJJJ...',
    '...jJJj..jJJj...', '...FFFF..FFFF...', '..FFFFF..FFFFF..', '..fffff..fffff..',
  ]);
  const UPPER = 18; // lignes du haut du corps (assise, à vélo, derrière un bureau)

  // Tenues : remplacement de couleurs sur le même dessin.
  SX.outfits = {
    chemise: {},
    sweat: { W: 'G', w: 'g' }, // oraux de 3/2
    noir: { W: 'K', w: 'k' }, // rentrée en amphi
    combi: { W: 'N', w: 'n', J: 'N', j: 'n', F: 'K', f: 'k' }, // TP en élevage
  };

  // Jambes écartées une image sur deux (marche).
  function stride(rows, n) {
    const half = rows[0].length / 2;
    return rows.map((r, i) => (i < rows.length - n ? r : r.slice(1, half) + '..' + r.slice(half, -1)));
  }
  const STRIDE = stride(SIXTINE, 8);

  SX.drawMap = (g, rows, pal, x, y, o = {}) => {
    const w = rows[0].length, k = o.scale || 1;
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        let ch = row[c];
        if (ch === '.') continue;
        if (o.swap && o.swap[ch]) ch = o.swap[ch];
        const col = pal[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x + (o.flip ? w - 1 - c : c) * k, y + r * k, k, k);
      }
    }
  };

  // Sixtine, centrée en cx, pieds en bottom. o : outfit, walk (phase), upper (haut du corps seul), flip, blink.
  SX.drawSixtine = (g, cx, bottom, o = {}) => {
    let rows = o.walk ? STRIDE : SIXTINE;
    if (o.upper) rows = rows.slice(0, UPPER);
    const swap = Object.assign({}, SX.outfits[o.outfit || 'chemise']);
    if (o.blink) swap.E = 'S';
    if (o.smile) swap.M = 'M';
    const k = o.scale || 1, x = Math.round(cx - rows[0].length * k / 2), y = Math.round(bottom - rows.length * k);
    SX.drawMap(g, rows, SX.pal, x, y, { swap, flip: o.flip, scale: k });
  };

  // Chattes assises, vues de face. k oreilles, c pelage, t rayures, w poitrail, E yeux, p nez.
  const CAT = pad([
    '.k.....k...', '.kk...kk...', '.ccccccc...', '.cEcccEc...', '.ccctccc...', '..ccpcc....',
    '..cwwwc..t.', '.ccwwwcc..t', '.ctwwwtc..t', '.ctwwwtcctt', '.cc.c.cc...',
  ]);
  SX.catPal = {
    bridget: { k: '#7d7068', c: '#e6d6c0', t: '#9c8f84', w: '#f4ecdf', E: '#c07f2a', p: '#e9a0a0' },
    bebe: { k: '#3a322b', c: '#86735c', t: '#2f2a25', w: '#f6f4ef', E: '#b9be4c', p: '#d9806a' },
  };
  SX.drawCat = (g, who, x, bottom, t = 0, o = {}) => {
    const pal = SX.catPal[who], k = o.scale || 1;
    const blink = (Math.floor((t + (who === 'bebe' ? 1.3 : 0)) * 10) % 31) === 0;
    SX.drawMap(g, CAT, pal, Math.round(x), Math.round(bottom - CAT.length * k), { swap: blink ? { E: 'c' } : null, flip: o.flip, scale: k });
    if (Math.floor(t * 3) % 2) { g.fillStyle = pal.t; g.fillRect(Math.round(x) + (o.flip ? -1 : 10) * k, Math.round(bottom) - 6 * k, k, k); } // la queue bat
  };
  SX.CAT_W = CAT[0].length;

  // Nash : chien de berger fauve, museau noir, collier rouge ; vu de profil, tête à gauche.
  const NASH = pad([
    '...K..K', '...KK.KK', '...KCCKC', '..KCCECC', 'KKKKCCCC', 'KKKKCCCCR',
    '....CCCCRCCCCCCCCCCC', '.....CCCCCCCCCCCCCCCC.C', '.....CCCCCCCCCCCCCCCCCC', '.....cCCCCCCCCCCCCCCc',
    '.....CC.CC......CC.CC', '.....CC.CC......CC.CC', '.....CC.CC......CC.CC', '.....KK.KK......KK.KK',
  ]);
  const NASH_PAL = { K: '#1e1a18', C: '#c9a16b', c: '#a9834f', E: '#4a2c12', R: '#d23a3a' };
  SX.drawNash = (g, x, bottom, t = 0, o = {}) => {
    const k = o.scale || 1;
    SX.drawMap(g, NASH, NASH_PAL, Math.round(x), Math.round(bottom - NASH.length * k), { flip: o.flip, scale: k });
    if (Math.floor(t * 6) % 2) { g.fillStyle = NASH_PAL.C; g.fillRect(Math.round(x) + (o.flip ? -1 : 23) * k, Math.round(bottom) - 8 * k, k, 2 * k); } // queue qui remue
  };

  // Vache blanche tachetée (dessin par rectangles), vue de profil, tête à droite.
  SX.drawCow = (g, x, bottom, turn = 0) => {
    const B = '#f2ece2', D = '#5a4636', P = '#e8a6a0';
    g.fillStyle = B; g.fillRect(x, bottom - 30, 44, 20); // corps
    g.fillRect(x + 2, bottom - 10, 4, 10); g.fillRect(x + 10, bottom - 10, 4, 10); g.fillRect(x + 32, bottom - 10, 4, 10); g.fillRect(x + 39, bottom - 10, 4, 10);
    g.fillStyle = D; g.fillRect(x + 8, bottom - 27, 7, 5); g.fillRect(x + 24, bottom - 24, 5, 4); g.fillRect(x + 34, bottom - 29, 4, 3);
    g.fillStyle = P; g.fillRect(x + 20, bottom - 10, 6, 3);
    g.fillStyle = B; g.fillRect(x - 3, bottom - 28, 3, 14); // queue
    // tête : se retourne vers l'arrière quand turn = 1
    const hx = turn ? x + 30 : x + 42, hy = bottom - 36;
    g.fillStyle = B; g.fillRect(hx, hy, 12, 12);
    g.fillStyle = P; g.fillRect(turn ? hx - 2 : hx + 8, hy + 7, 6, 5);
    g.fillStyle = '#1b1b1b'; g.fillRect(turn ? hx + 2 : hx + 7, hy + 3, 2, 2);
    g.fillStyle = '#cfc6b6'; g.fillRect(hx + 1, hy - 3, 2, 3); g.fillRect(hx + 9, hy - 3, 2, 3);
  };

  // Silhouette générique (personnes des photos de groupe, non reconnaissables).
  const SKIN = ['#f1cdb8', '#e7b896', '#d39b76', '#b9805e'], HAIR = ['#2b1d14', '#5c3926', '#8a5a32', '#c79b5a', '#1d1b20'];
  SX.drawPerson = (g, x, bottom, seed, o = {}) => {
    const r = (k) => SX.hash(seed * 13 + k);
    const h = o.h || 22, body = o.body || '#1d1b20', long = r(3) > 0.5;
    const hair = HAIR[Math.floor(r(1) * HAIR.length)], skin = SKIN[Math.floor(r(2) * SKIN.length)];
    g.fillStyle = body; g.fillRect(x - 4, bottom - h + 8, 8, h - 8);
    g.fillStyle = hair; g.fillRect(x - 3, bottom - h, 6, 4); if (long) g.fillRect(x - 4, bottom - h + 2, 8, 6);
    g.fillStyle = skin; g.fillRect(x - 2, bottom - h + 2, 4, 5);
    if (o.print) { for (let i = 0; i < 4; i++) { g.fillStyle = ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff'][(i + seed) % 4]; g.fillRect(x - 3 + i * 2, bottom - h + 11, 1, 2); } }
  };

  // Vélo de profil, roues de rayon 7 ; (x, ground) = roue arrière au sol.
  SX.drawBike = (g, x, ground, t) => {
    const wheel = (cx) => {
      g.fillStyle = '#222';
      for (let a = 0; a < 28; a++) { const an = a / 28 * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(an) * 7), Math.round(ground - 7 + Math.sin(an) * 7), 1, 1); }
      g.fillStyle = '#9aa0a8';
      for (let k = 0; k < 3; k++) { const an = t * 9 + k * Math.PI / 3; for (let d = -6; d <= 6; d += 2) g.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(ground - 7 + Math.sin(an) * d), 1, 1); }
    };
    wheel(x); wheel(x + 26);
    g.strokeStyle = '#2f7d8c'; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(x, ground - 7); g.lineTo(x + 10, ground - 7); g.lineTo(x + 7, ground - 18); g.lineTo(x, ground - 7);
    g.moveTo(x + 10, ground - 7); g.lineTo(x + 22, ground - 18); g.lineTo(x + 7, ground - 18);
    g.moveTo(x + 22, ground - 18); g.lineTo(x + 26, ground - 7); g.moveTo(x + 22, ground - 18); g.lineTo(x + 21, ground - 22);
    g.stroke();
    g.fillStyle = '#222'; g.fillRect(x + 5, ground - 20, 5, 2); g.fillRect(x + 19, ground - 23, 5, 1); // selle, guidon
    g.fillStyle = '#b07a3c'; g.fillRect(x + 23, ground - 22, 9, 6); g.fillStyle = '#8a5a2a'; g.fillRect(x + 23, ground - 22, 9, 1); // panier
  };

  // Empreinte de patte (x devenu patte, fin de l'intro).
  SX.drawPaw = (g, cx, cy, s, color) => {
    g.fillStyle = color;
    const disc = (x, y, r) => { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); g.fillRect(Math.round(x - w), Math.round(y + dy), 2 * w + 1, 1); } };
    disc(cx, cy + 2 * s, 3 * s);
    disc(cx - 4 * s, cy - 3 * s, 1.4 * s); disc(cx - 1.4 * s, cy - 5 * s, 1.4 * s); disc(cx + 1.4 * s, cy - 5 * s, 1.4 * s); disc(cx + 4 * s, cy - 3 * s, 1.4 * s);
  };

  // Fraction empilée a/b, centrée en x (haut en y).
  SX.frac = (g, a, b, x, y, s, color) => {
    const w = Math.max(SX.textWidth(a, s), SX.textWidth(b, s)) + 2 * s;
    SX.text(g, a, x, y, { scale: s, align: 'center', color });
    g.fillStyle = color; g.fillRect(Math.round(x - w / 2), y + 8 * s, w, Math.max(1, s));
    SX.text(g, b, x, y + 10 * s, { scale: s, align: 'center', color });
  };

  // Bandeau de légende en bas, texte tapé à la machine.
  SX.caption = (g, str, local, o = {}) => {
    const n = Math.floor(Math.max(0, local - (o.delay || 0)) * 40);
    if (n <= 0) return;
    const y = o.y ?? SX.H - 16;
    g.fillStyle = 'rgba(10,8,24,0.78)'; g.fillRect(0, y - 4, SX.W, 15);
    SX.text(g, str.slice(0, n), SX.W / 2 - SX.textWidth(str) / 2, y, { color: o.color || '#ffe9a8', shadow: '#000' });
  };

  // Fondu au noir en entrée et en sortie de scène.
  SX.fade = (g, local, dur, d = 0.3) => {
    const a = local < d ? 1 - local / d : local > dur - d ? (local - (dur - d)) / d : 0;
    if (a > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; g.fillRect(0, 0, SX.W, SX.H); }
  };

  // Photo nette, o.w unités de large (hauteur au prorata), dans un cadre (option : cadre photo). Rien si l'image manque.
  SX.photo = (g, img, x, y, o = {}) => {
    if (!img || !img.naturalWidth) return { w: o.w || 0, h: 0 };
    const w = o.w, h = w * img.naturalHeight / img.naturalWidth;
    if (o.polaroid) { g.fillStyle = '#00000055'; g.fillRect(x - 2, y - 2, w + 8, h + 18); g.fillStyle = '#f7f3ea'; g.fillRect(x - 4, y - 4, w + 8, h + 18); }
    else if (o.frame) { g.fillStyle = o.frame; g.fillRect(x - 2, y - 2, w + 4, h + 4); }
    g.drawImage(img, x, y, w, h);
    if (o.polaroid && o.label) SX.text(g, o.label, x + w / 2, y + h + 4, { align: 'center', color: '#2a2430' });
    return { w, h };
  };

  // Contour simplifié de la France (longitude, latitude) et projection dans l'écran.
  SX.FRANCE = [
    [2.5, 51.1], [1.6, 50.9], [1.6, 50.2], [0.2, 49.7], [-0.2, 49.3], [-1.3, 49.4], [-1.9, 49.7], [-1.6, 48.6], [-3.0, 48.8],
    [-4.7, 48.5], [-4.3, 47.8], [-3.0, 47.5], [-2.2, 47.2], [-2.0, 46.8], [-1.2, 46.1], [-1.2, 45.5], [-1.25, 44.6], [-1.5, 43.5],
    [-1.8, 43.35], [-0.5, 42.8], [0.7, 42.8], [1.7, 42.5], [3.2, 42.4], [3.0, 43.2], [4.0, 43.5], [5.3, 43.3], [6.2, 43.1],
    [7.0, 43.5], [7.5, 43.8], [7.0, 44.2], [6.9, 45.1], [6.8, 45.8], [6.2, 46.3], [6.0, 46.6], [6.9, 47.4], [7.6, 47.6],
    [7.8, 48.6], [8.2, 49.0], [6.4, 49.5], [5.8, 49.5], [4.8, 50.1], [4.2, 49.95], [4.1, 50.3], [3.2, 50.6],
  ];
  SX.CORSE = [[9.4, 43.0], [9.6, 42.2], [9.2, 41.4], [8.6, 41.9], [8.7, 42.6]];
  SX.proj = (lon, lat) => [Math.round(20 + (lon + 5) * 11.6), Math.round(8 + (51.3 - lat) * 16.8)];
})(globalThis.SX);
