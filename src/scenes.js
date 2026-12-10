// Les scènes du film, dans l'ordre. Chaque scène : id, duration (s), draw(g, local, api).
globalThis.SX = globalThis.SX || {};
(function (SX) {
  const W = SX.W, H = SX.H;
  const CHALK = '#e8efe6', GOLD = '#ffd34e';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

  // Bruitage joué une seule fois quand la scène atteint l'instant `at`.
  const cue = (api, key, local, at, sfx) => {
    if (api.still || local < at || api.fired.has(key)) return;
    api.fired.add(key); api.audio.sfx(sfx || key);
  };

  // Texte qui s'efface vers le haut (ancienne borne) ou arrive par le bas (nouvelle).
  const swapText = (g, a, b, x, y, s, p, color) => {
    const k = ease(p);
    g.save();
    g.globalAlpha = 1 - k; SX.text(g, a, x, Math.round(y - k * 8), { scale: s, color });
    g.globalAlpha = k; SX.text(g, b, x, Math.round(y + (1 - k) * 8), { scale: s, color: k >= 1 ? GOLD : color });
    g.restore();
  };

  // ---------- 1. L'intégrale du 5/2 ----------
  const SIGN = [[157, 31], [155, 28], [152, 28], [150, 31], [149, 37], [148, 60], [147, 83], [146, 89], [143, 92], [140, 92], [139, 89]];
  function traceSign(g, p, color) {
    const segs = SIGN.length - 1, upto = p * segs;
    g.fillStyle = color;
    for (let i = 0; i < segs && i < upto; i++) {
      const [x0, y0] = SIGN[i], [x1, y1] = SIGN[i + 1], f = Math.min(1, upto - i);
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
      for (let k = 0; k <= n * f; k++) { const u = k / n; g.fillRect(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u), 2, 2); }
    }
  }
  const integrale = {
    id: 'integrale', duration: 5,
    draw(g, t, api) {
      g.fillStyle = '#6e4626'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#173326'; g.fillRect(6, 6, W - 12, H - 12);
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(232,239,230,0.06)'; g.fillRect(6 + SX.hash(i) * (W - 14), 6 + SX.hash(i + 99) * (H - 14), 2, 1); } // poussière de craie
      g.fillStyle = '#c9c2b0'; g.fillRect(40, H - 14, 26, 4); // craie posée sur le rebord
      if (t > 0.2) SX.frac(g, '3', '2', 92, 42, 2, CHALK);
      if (t > 0.2 && t < 2.4) cue(api, 'chalk1', t, 0.2, 'chalk');
      if (t > 0.45) SX.text(g, '=', 108, 52, { scale: 2, color: CHALK });
      traceSign(g, clamp01((t - 0.5) / 0.6), CHALK);
      if (t > 0.6 && t < 1.2) cue(api, 'chalk2', t, 0.7, 'chalk');
      const sw = clamp01((t - 2.3) / 0.6);
      if (t > 1.1) {
        if (sw <= 0) { SX.text(g, '2', 160, 16, { scale: 2, color: CHALK }); SX.text(g, '1', 130, 92, { scale: 2, color: CHALK }); }
        else { swapText(g, '2', '3', 160, 16, 2, sw, CHALK); swapText(g, '1', '2', 130, 92, 2, sw, CHALK); }
      }
      if (sw > 0) { // le résultat passe de 3/2 à 5/2
        g.fillStyle = '#173326'; g.fillRect(80, 40, 26, 38);
        const k = ease(sw);
        g.save(); g.globalAlpha = 1 - k; SX.frac(g, '3', '2', 92, 42, 2, CHALK); g.globalAlpha = k; SX.frac(g, '5', '2', 92, 42, 2, k >= 1 ? GOLD : CHALK); g.restore();
        cue(api, 'swap', t, 2.3, 'whoosh'); cue(api, 'five', t, 2.95, 'coin');
      }
      if (t > 1.4) {
        const paw = clamp01((t - 3.7) / 0.4);
        g.save(); g.globalAlpha = 1 - paw; SX.text(g, 'x', 170, 52, { scale: 2, color: CHALK }); g.restore();
        if (paw > 0) { SX.drawPaw(g, 175, 57, 1 + paw * 0.4, GOLD); cue(api, 'paw', t, 3.75, 'meow'); }
        SX.text(g, 'dx', 190, 52, { scale: 2, color: CHALK });
      }
      if (t < 2.4) SX.caption(g, SX.copy.integrale[0], t, { delay: 1.2 });
      else if (t < 3.7) SX.caption(g, SX.copy.integrale[1], t - 2.4);
      else SX.caption(g, SX.copy.integrale[2], t - 3.7, { color: GOLD });
      SX.fade(g, t, this.duration);
    },
  };

  // ---------- 2. Prépa à Janson-de-Sailly ----------
  function facadeJanson(g) {
    g.fillStyle = '#ddd5c4'; g.fillRect(0, 0, W, 152);
    g.fillStyle = '#cbc2af'; for (let y = 12; y < 150; y += 14) g.fillRect(0, y, W, 1);
    for (let y = 0; y < 150; y += 14) for (let x = (y / 14) % 2 ? 0 : 20; x < W; x += 40) g.fillRect(x, y, 1, 14);
    // porte cintrée
    g.fillStyle = '#b9ae98';
    for (let dy = -54; dy <= 0; dy++) { const w = Math.round(Math.sqrt(54 * 54 - dy * dy)); g.fillRect(160 - w, 78 + dy, 2 * w, 1); }
    g.fillRect(106, 78, 108, 74);
    g.fillStyle = '#6e4a2a';
    for (let dy = -48; dy <= 0; dy++) { const w = Math.round(Math.sqrt(48 * 48 - dy * dy)); g.fillRect(160 - w, 78 + dy, 2 * w, 1); }
    g.fillStyle = '#9fb0b8'; // vitrage de l'imposte
    for (let dy = -44; dy <= -2; dy++) { const w = Math.round(Math.sqrt(44 * 44 - dy * dy)); g.fillRect(160 - w, 76 + dy, 2 * w, 1); }
    g.fillStyle = '#6e4a2a'; for (let x = 124; x < 200; x += 12) g.fillRect(x, 32, 2, 46); g.fillRect(116, 54, 88, 2);
    g.fillStyle = '#4a2f18'; g.fillRect(112, 78, 96, 12);
    SX.text(g, 'JANSON DE SAILLY', 160, 81, { align: 'center', color: '#e2bd57' });
    g.fillStyle = '#8a5a2e'; g.fillRect(112, 90, 96, 62);
    g.fillStyle = '#6e4a2a'; g.fillRect(159, 90, 2, 62);
    for (const x of [118, 166]) { g.fillStyle = '#9fb0b8'; g.fillRect(x, 96, 14, 22); g.fillRect(x + 20, 96, 14, 22); g.fillStyle = '#734a26'; g.fillRect(x, 124, 34, 22); }
    g.fillStyle = '#a8a296'; g.fillRect(96, 152, 128, 4); g.fillRect(90, 156, 140, 4);
    g.fillStyle = '#bdb7ad'; g.fillRect(0, 160, W, 20);
  }
  function fence(g) {
    g.fillStyle = '#16161a';
    g.fillRect(0, 116, W, 2); g.fillRect(0, 158, W, 2);
    for (let x = 2; x < W; x += 7) { g.fillRect(x, 112, 1, 48); g.fillRect(x - 1, 112, 3, 2); g.fillRect(x, 110, 1, 2); }
  }
  const janson = {
    id: 'janson', duration: 3.5,
    draw(g, t, api) {
      facadeJanson(g);
      fence(g);
      const walk = clamp01(t / 1.6), x = -20 + ease(walk) * 100;
      SX.drawCat(g, 'bridget', x - 62, 178, t, { scale: 2 });
      SX.drawCat(g, 'bebe', x - 38, 178, t + 0.4, { scale: 2 });
      SX.drawSixtine(g, x, 178, { walk: walk < 1 && Math.floor(t * 8) % 2, scale: 2 });
      SX.copy.prepaMots.forEach((m, i) => { // les mots de la prépa surgissent
        const at = 1.2 + i * 0.45;
        if (t < at) return;
        cue(api, 'mot' + i, t, at, 'coin');
        const k = ease((t - at) / 0.25), mx = 226 + (i % 2) * 40, my = 24 + i * 22;
        g.fillStyle = '#1a1423'; g.fillRect(mx - 2, my - 3, SX.textWidth(m) + 4 + 1, 13);
        SX.text(g, m.slice(0, Math.ceil(m.length * k)), mx, my, { color: ['#7fd6ff', GOLD, '#ff9f7a', '#9ff59a'][i % 4] });
      });
      SX.caption(g, SX.copy.janson, t, { delay: 0.2, y: 4 });
      SX.fade(g, t, this.duration);
    },
  };

  // ---------- 3. Concours de 3/2 : Agro, et le choix de refaire une année ----------
  const agro = {
    id: 'agro', duration: 4.5,
    draw(g, t, api) {
      g.fillStyle = '#231b3a'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 4) { g.fillStyle = '#ffffff08'; g.fillRect(0, y, W, 1); }
      const img = api.assets.oraux, { w, h } = SX.photo(g, img, 22, 22, { frame: GOLD });
      SX.text(g, SX.copy.oraux, 22 + w / 2, 26 + h, { align: 'center', color: '#c9c2e0' });
      SX.text(g, SX.copy.concours3.slice(0, Math.floor(t * 24)), 100, 22, { scale: 2, color: '#7fd6ff', shadow: '#000' });
      // la feuille de résultats arrive, puis s'envole
      if (t > 0.9) {
        const inK = ease((t - 0.9) / 0.4), out = ease((t - 3.1) / 0.5);
        const px = Math.round(100 + (1 - inK) * 240 + out * 30), py = Math.round(48 - out * 90);
        g.fillStyle = '#00000066'; g.fillRect(px + 3, py + 3, 150, 40);
        g.fillStyle = '#f7f3ea'; g.fillRect(px, py, 150, 40);
        SX.text(g, SX.copy.resultat, px + 8, py + 8, { color: '#2a2430' });
        g.fillStyle = '#c8c0b0'; for (let i = 0; i < 3; i++) g.fillRect(px + 8, py + 20 + i * 5, 90 - i * 20, 1);
        if (t > 1.6) { // tampon ADMISE
          const s = t < 1.75 ? 2 : 1;
          g.strokeStyle = '#d23a3a'; g.lineWidth = 1; g.strokeRect(px + 92 - s, py + 18 - s, 50 + 2 * s, 14 + 2 * s);
          SX.text(g, SX.copy.admise, px + 117, py + 22, { align: 'center', color: '#d23a3a' });
          cue(api, 'stamp', t, 1.6);
        }
        if (t > 3.1) cue(api, 'vole', t, 3.1, 'whoosh');
      }
      SX.drawCat(g, 'bridget', 18, 174, t, { scale: 2 });
      SX.drawCat(g, 'bebe', 48, 174, t, { scale: 2 });
      if (t > 2.2) {
        SX.drawSixtine(g, 290, 176, { outfit: 'sweat', blink: Math.floor(t * 5) % 9 === 0, scale: 2 });
        const n = Math.floor((t - 2.3) * 30), bub = SX.copy.nonMerci;
        g.fillStyle = '#ffffff'; g.fillRect(90, 112, 160, 26); g.fillRect(244, 136, 8, 4); g.fillRect(250, 140, 6, 3);
        bub.forEach((l, i) => SX.text(g, l.slice(0, Math.max(0, n - (i ? bub[0].length : 0))), 96, 116 + i * 10, { color: '#1a1423' }));
      }
      if (t > 3.4) {
        const k = ease((t - 3.4) / 0.3);
        SX.text(g, '3/2', 118, 70, { scale: 3, color: '#8c86a8' });
        SX.text(g, '→', 176, 70, { scale: 3, color: GOLD });
        g.save(); g.globalAlpha = k; SX.text(g, '5/2', 204, 70, { scale: 3, color: GOLD, shadow: '#000' }); g.restore();
        cue(api, 'cinq', t, 3.45, 'power');
      }
      SX.fade(g, t, this.duration);
    },
  };

  // ---------- 4. L'année de 5/2 : travailler encore, avec précision ----------
  const travail = {
    id: 'travail', duration: 3,
    draw(g, t, api) {
      g.fillStyle = '#1b2240'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0e1430'; g.fillRect(30, 20, 60, 50); g.fillStyle = '#3a4570'; g.fillRect(58, 20, 3, 50); g.fillRect(30, 43, 60, 3);
      g.fillStyle = '#f3e9b8'; g.fillRect(70, 28, 8, 8); g.fillStyle = '#0e1430'; g.fillRect(73, 27, 6, 6); // lune
      // horloge qui s'emballe : les jours défilent
      const cx = 262, cy = 40;
      g.fillStyle = '#e8e2d0'; for (let dy = -13; dy <= 13; dy++) { const w = Math.round(Math.sqrt(169 - dy * dy)); g.fillRect(cx - w, cy + dy, 2 * w + 1, 1); }
      g.strokeStyle = '#1a1423'; g.lineWidth = 1.5; g.beginPath();
      g.moveTo(cx, cy); g.lineTo(cx + Math.sin(t * 9) * 10, cy - Math.cos(t * 9) * 10);
      g.moveTo(cx, cy); g.lineTo(cx + Math.sin(t * 0.75) * 6, cy - Math.cos(t * 0.75) * 6); g.stroke();
      // lampe et halo
      g.fillStyle = 'rgba(255,220,120,0.16)'; g.beginPath(); g.moveTo(209, 73); g.lineTo(150, 128); g.lineTo(268, 128); g.fill();
      g.fillStyle = '#3a3a44'; g.fillRect(226, 70, 3, 58); g.fillStyle = '#e0812c'; g.fillRect(198, 64, 22, 9);
      SX.drawSixtine(g, 160, 128, { upper: true, blink: Math.floor(t * 4) % 7 === 0, scale: 2 });
      g.fillStyle = '#6e4a2a'; g.fillRect(40, 128, 250, 8); g.fillStyle = '#4a2f18'; g.fillRect(50, 136, 6, 44); g.fillRect(274, 136, 6, 44);
      // la pile de livres monte
      const n = Math.min(9, Math.floor(t * 3.6) + 1), cols = ['#c0392b', '#2f5fd0', '#2e8b57', '#e0a020', '#7d3c98', '#16a085', '#d35400', '#34495e', '#b03a5b'];
      for (let i = 0; i < n; i++) { g.fillStyle = cols[i]; g.fillRect(70 + (i % 2) * 2, 122 - i * 6, 30, 6); g.fillStyle = '#f3ecd8'; g.fillRect(98 + (i % 2) * 2, 123 - i * 6, 2, 4); }
      if (n > 1 && Math.floor(t * 3.6) !== Math.floor((t - 1 / 30) * 3.6)) cue(api, 'livre' + n, t, 0, 'clic');
      SX.drawCat(g, 'bridget', 74, 122 - n * 6, t, { scale: 2 });
      SX.drawCat(g, 'bebe', 236, 128, t, { flip: true, scale: 2 });
      SX.caption(g, SX.copy.travail, t, { delay: 0.2 });
      SX.fade(g, t, this.duration);
    },
  };

  // ---------- 5. Concours de 5/2 : les quatre écoles, puis Toulouse ----------
  const carte = {
    id: 'carte', duration: 4.5,
    draw(g, t, api) {
      g.fillStyle = '#1d4f7a'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { g.fillStyle = '#2a6694'; g.fillRect(Math.round(SX.hash(i) * W), Math.round(SX.hash(i + 7) * H), 4, 1); }
      for (const poly of [SX.FRANCE, SX.CORSE]) {
        g.beginPath(); poly.forEach(([lo, la], i) => { const [x, y] = SX.proj(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
        g.fillStyle = '#efe4c8'; g.fill(); g.strokeStyle = '#b89a62'; g.lineWidth = 1; g.stroke();
      }
      SX.text(g, SX.copy.concours5, 200, 14, { color: '#7fd6ff', shadow: '#000' });
      SX.copy.ecoles.forEach(([nom, lon, lat, dx], i) => {
        const at = 0.4 + i * 0.5;
        if (t < at) return;
        cue(api, 'ecole' + i, t, at, 'coin');
        const [x, y] = SX.proj(lon, lat), k = ease((t - at) / 0.25), r = Math.round(2 + k * 2 + (k < 1 ? 2 : 0));
        g.fillStyle = GOLD; g.fillRect(x - r, y, 2 * r + 1, 1); g.fillRect(x, y - r, 1, 2 * r + 1); g.fillRect(x - 1, y - 1, 3, 3);
        const lx = dx < 0 ? x - 6 - SX.textWidth(nom) : x + 6;
        g.fillStyle = '#efe4c8'; g.fillRect(lx - 1, y - 4, SX.textWidth(nom) + 2, 9);
        SX.text(g, nom, lx, y - 3, { color: '#1a1423' });
        SX.text(g, '✓ ' + nom, 200, 30 + i * 12, { color: GOLD });
      });
      if (t > 2.6) SX.text(g, SX.copy.quatreSurQuatre, 200, 82, { color: '#ffffff', shadow: '#000' });
      // l'aiguille et son fil se plantent sur Toulouse
      if (t > 2.8) {
        const [tx, ty] = SX.proj(1.44, 43.6), k = ease((t - 2.8) / 0.6), ny = Math.round(-30 + (ty + 30) * k);
        g.strokeStyle = '#d23a3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(W - 10, -5);
        g.quadraticCurveTo(tx + 60, ny - 60, tx + 1, ny - 26); g.stroke();
        g.fillStyle = '#d8dde4'; g.fillRect(tx, ny - 28, 2, 28); g.fillStyle = '#ffffff'; g.fillRect(tx, ny - 28, 1, 20);
        if (k >= 1) {
          cue(api, 'pin', t, 3.4);
          const pr = ((t - 3.4) * 30) % 18;
          g.strokeStyle = 'rgba(255,211,78,' + (1 - pr / 18) + ')'; g.strokeRect(tx - pr, ty - pr, 2 * pr, 2 * pr);
          SX.text(g, SX.copy.toulouse, 200, 102, { scale: 1, color: GOLD, shadow: '#000' });
        }
      }
      SX.caption(g, SX.copy.classement, t, { delay: 0.3 });
      SX.fade(g, t, this.duration);
    },
  };

  // ---------- 6. Toulouse à vélo ----------
  const velo = {
    id: 'velo', duration: 3,
    draw(g, t, api) {
      for (let y = 0; y < 100; y++) { g.fillStyle = y < 50 ? '#f6c59a' : '#fcdcb8'; if (y % 2 === 0 || y > 50) g.fillRect(0, y, W, 1); }
      g.fillStyle = '#fff2d0'; g.fillRect(250, 18, 14, 14);
      // toits et façades de brique rose (plan lointain)
      const off1 = (t * 18) % 64;
      for (let i = -1; i < 7; i++) {
        const x = Math.round(i * 64 - off1), hgt = 40 + (((i % 3) + 3) % 3) * 8;
        g.fillStyle = i % 2 ? '#d07a5e' : '#c56d53'; g.fillRect(x, 100 - hgt, 62, hgt);
        g.fillStyle = '#a2523d'; g.fillRect(x, 100 - hgt, 62, 3);
        g.fillStyle = '#f3dcc4'; for (let wx = x + 6; wx < x + 58; wx += 12) for (let wy = 100 - hgt + 8; wy < 92; wy += 12) { g.fillRect(wx, wy, 5, 7); g.fillRect(wx, wy - 1, 5, 1); }
      }
      // Garonne et pont de brique à arches
      g.fillStyle = '#4f86a0'; g.fillRect(0, 108, W, 22);
      for (let i = 0; i < 18; i++) { g.fillStyle = '#7fb0c6'; g.fillRect(Math.round((SX.hash(i) * W + t * 30) % W), 112 + Math.round(SX.hash(i + 5) * 14), 6, 1); }
      const off2 = (t * 40) % 48;
      g.fillStyle = '#c0644a'; g.fillRect(0, 100, W, 8);
      for (let i = -1; i < 8; i++) { const ax = Math.round(i * 48 - off2); g.fillRect(ax, 108, 10, 14); g.fillStyle = '#8f4734'; g.fillRect(ax + 3, 102, 4, 4); g.fillStyle = '#c0644a'; }
      // quai et chaussée
      g.fillStyle = '#e1ad93'; g.fillRect(0, 130, W, 50);
      g.fillStyle = '#c99580'; g.fillRect(0, 130, W, 3);
      const off3 = (t * 120) % 24; g.fillStyle = '#f5e6d8'; for (let x = -24; x < W + 24; x += 24) g.fillRect(Math.round(x - off3), 168, 12, 2);
      // Sixtine pédale, les deux chattes dans le panier
      const bx = 120, gr = 162, bob = Math.floor(t * 8) % 2;
      const crank = t * 10, hip = [bx + 8, gr - 20];
      for (const ph of [0, Math.PI]) {
        const px = bx + 10 + Math.cos(crank + ph) * 3, py = gr - 7 + Math.sin(crank + ph) * 3;
        g.strokeStyle = ph ? '#2f4569' : '#47648f'; g.lineWidth = 2; g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo((hip[0] + px) / 2 + 3, (hip[1] + py) / 2 - 1); g.lineTo(px, py); g.stroke();
      }
      SX.drawBike(g, bx, gr, t);
      SX.drawSixtine(g, bx + 9, gr - 19 - bob, { upper: true });
      for (const [i, who] of [[0, 'bridget'], [1, 'bebe']]) {
        const p = SX.catPal[who], cx = bx + 24 + i * 4;
        g.fillStyle = p.k; g.fillRect(cx, gr - 27, 1, 1); g.fillRect(cx + 3, gr - 27, 1, 1);
        g.fillStyle = p.c; g.fillRect(cx, gr - 26, 4, 4); g.fillStyle = p.E; g.fillRect(cx + 1, gr - 25, 1, 1); g.fillRect(cx + 3, gr - 25, 1, 1);
      }
      cue(api, 'bell', t, 0.9);
      SX.caption(g, SX.copy.velo, t, { delay: 0.2, y: 4 });
      SX.fade(g, t, this.duration);
    },
  };

  // ---------- 7. La vie à l'ENVT : rentrée, TP, Nash, la famille ----------
  function amphi(g, t) {
    g.fillStyle = '#c99c66'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b98b57'; for (let x = 0; x < W; x += 16) g.fillRect(x, 0, 1, 90);
    g.fillStyle = '#e8e2d0'; g.fillRect(280, 12, 12, 12); g.fillStyle = '#1a1423'; g.fillRect(285, 14, 1, 5); g.fillRect(285, 18, 4, 1);
    for (let row = 0; row < 4; row++) { // gradins, du fond vers l'avant
      const y = 60 + row * 26, n = 11 - row;
      for (let i = 0; i < n; i++) SX.drawPerson(g, 16 + i * (W / n) + (row % 2) * 8, y, row * 20 + i, { h: 16 + row * 3, body: ['#ffffff', '#1d1b20', '#c0392b', '#7d8aa0'][(i + row) % 4] });
      g.fillStyle = '#e0b880'; g.fillRect(0, y, W, 4); g.fillStyle = '#a87b4a'; g.fillRect(0, y + 4, W, 3);
    }
    SX.drawSixtine(g, 262, 162, { upper: true, outfit: 'noir', blink: Math.floor(t * 4) % 9 === 0 });
    g.fillStyle = '#e0b880'; g.fillRect(0, 162, W, 6); g.fillStyle = '#a87b4a'; g.fillRect(0, 168, W, 12);
    g.fillStyle = '#efe7d6'; g.fillRect(226, 154, 16, 8); g.fillStyle = '#1d1b20'; g.fillRect(226, 156, 16, 1); // sac en toile de l'école
  }
  function famille(g, t) {
    g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b1543d'; g.fillRect(0, 0, W, 14);
    g.fillStyle = '#f4f4f2'; for (let x = 8; x < W; x += 18) g.fillRect(x, 20, 10, 110);
    g.fillStyle = '#9c968c'; for (let x = 8; x < W; x += 18) g.fillRect(x + 10, 20, 2, 110);
    for (let i = 0; i < 15; i++) SX.drawPerson(g, 14 + i * 21, 128, 200 + i, { h: 34, body: i % 3 === 1 ? '#4a2f22' : '#121014' }); // parrains et marraines en tenue de soirée
    g.fillStyle = '#9f9a92'; g.fillRect(0, 140, W, 40); g.fillStyle = '#b7b2a8'; g.fillRect(0, 140, W, 3);
    for (let i = 0; i < 13; i++) { // nouveaux en t-shirt noir, assis sur le muret ; Sixtine est la dixième
      const x = 14 + i * 24;
      if (i === 9) {
        SX.drawSixtine(g, x, 150, { upper: true, outfit: 'noir' });
        g.fillStyle = '#121014'; g.fillRect(x - 7, 140, 14, 12);
        for (let k = 0; k < 5; k++) { g.fillStyle = ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff', '#ff9ff3'][k]; g.fillRect(x - 5 + k * 2, 144, 1, 2); }
      } else SX.drawPerson(g, x, 150, 300 + i, { h: 22, body: '#121014', print: true });
    }
  }
  const envt = {
    id: 'envt', duration: 5,
    draw(g, t, api) {
      if (t < 1.6) {
        amphi(g, t);
        SX.caption(g, SX.copy.rentree, t, { delay: 0.1, y: 4 });
      } else if (t < 3.3) {
        const l = t - 1.6;
        g.fillStyle = '#2f5d4a'; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 80; i++) { g.fillStyle = '#29523f'; g.fillRect(Math.round(SX.hash(i) * W), Math.round(SX.hash(i + 3) * H), 2, 2); }
        const drop = (k) => Math.round((1 - ease(k)) * -140);
        SX.photo(g, api.assets.tp, 34, 24 + drop(l / 0.35), { polaroid: true, label: SX.copy.tp });
        cue(api, 'moo', t, 1.75);
        if (l > 0.6) { SX.photo(g, api.assets.nash, 158, 52 + drop((l - 0.6) / 0.35), { polaroid: true, label: SX.copy.nash }); cue(api, 'woof', t, 2.35); }
        if (l > 1.0) SX.drawNash(g, 262, 172, t, {});
      } else {
        const l = t - 3.3;
        famille(g, t);
        cue(api, 'famille', t, 3.35, 'win');
        if (!api.still && Math.floor(l * 8) !== Math.floor((l - 1 / 30) * 8)) api.particles.burst(40 + SX.hash(Math.floor(l * 8)) * 240, 10, 6, { colors: ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff'], speed: 30, gravity: 40, life: 1.4 });
        SX.caption(g, SX.copy.famille, l, { delay: 0.1 });
      }
      SX.fade(g, t, this.duration);
    },
  };

  // ---------- 8. Fin ----------
  const fin = {
    id: 'fin', duration: 3.5,
    draw(g, t, api) {
      g.fillStyle = '#14122a'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 50; i++) { g.fillStyle = (Math.floor(t * 4 + i) % 5) ? '#3a3560' : '#ffffff'; g.fillRect(Math.round(SX.hash(i) * W), Math.round(SX.hash(i + 50) * H), 1, 1); }
      const img = api.assets.portrait, k = ease(t / 0.6), w = Math.round(img.naturalWidth / 2) || img.width;
      g.save(); g.globalAlpha = k; SX.photo(g, img, Math.round(W / 2 - w / 2), 10, { frame: GOLD }); g.restore();
      SX.drawCat(g, 'bridget', 92, 84, t, { scale: 2 });
      SX.drawCat(g, 'bebe', 206, 84, t, { flip: true, scale: 2 });
      if (t > 0.6) SX.text(g, SX.copy.bravo, W / 2, 100, { scale: 2, align: 'center', color: GOLD, shadow: '#000' });
      if (t > 1.1) SX.text(g, SX.copy.docteure.slice(0, Math.floor((t - 1.1) * 30)), W / 2 - SX.textWidth(SX.copy.docteure) / 2, 124, { color: '#ffffff' });
      if (t > 1.9) SX.text(g, SX.copy.signature, W / 2, 144, { align: 'center', color: '#ff9fb8' });
      cue(api, 'bravo', t, 0.6, 'win');
      if (!api.still && t > 0.6 && Math.floor(t * 5) !== Math.floor((t - 1 / 30) * 5)) api.particles.burst(W / 2 + (SX.hash(Math.floor(t * 5)) - 0.5) * 200, 170, 1, { colors: ['#ff6b8b'], speed: 8, gravity: -25, life: 2.5, size: 2 });
      if (t < 0.3) SX.fade(g, t, 99);
    },
  };

  SX.scenes = [integrale, janson, agro, travail, carte, velo, envt, fin];
})(globalThis.SX);
