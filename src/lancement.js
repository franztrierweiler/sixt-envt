// Fond animé de l'écran de lancement (affiche du film) : Paris la nuit sous la pluie, lune voilée, tour Eiffel
// et son phare, toits de zinc aux fenêtres allumées, les deux chattes sur un faîte, métro aérien qui passe,
// vignettage, grain et fondu d'ouverture. Le titre et le bouton sont en HTML par-dessus (index.html, #affiche).
// Sans état : tout se calcule à partir de t (secondes depuis l'apparition de l'écran).
(function (SX) {
  const W = SX.W, H = SX.H;
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  function poly(g, pts, color) {
    g.fillStyle = color; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.fill();
  }
  function disc(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); g.closePath(); g.fill(); }

  // Ciel en bandes (nuit en haut, halo de la ville à l'horizon), étoiles qui scintillent.
  function sky(g, t) {
    const top = [7, 9, 26], mid = [30, 22, 56], low = [86, 44, 66];
    for (let y = 0; y < H; y += 6) {
      const k = y / 130, c = k < 0.6 ? mix(top, mid, k / 0.6) : mix(mid, low, Math.min(1, (k - 0.6) / 0.4));
      g.fillStyle = rgb(c); g.fillRect(0, y, W, 6.5);
    }
    for (let i = 0; i < 46; i++) {
      const x = hash(i) * W, y = hash(i + 100) * 80, a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * (1.5 + hash(i + 7)) + i));
      g.fillStyle = `rgba(255,244,214,${a.toFixed(3)})`; g.fillRect(x, y, hash(i + 3) > 0.85 ? 1 : 0.6, hash(i + 3) > 0.85 ? 1 : 0.6);
    }
  }

  // Lune et nuages qui passent devant.
  function moon(g, t) {
    const x = 62, y = 34;
    for (const [r, a] of [[30, 0.05], [21, 0.07], [14, 0.1]]) disc(g, x, y, r, `rgba(255,236,190,${a})`);
    disc(g, x, y, 9, '#f6eed6');
    disc(g, x + 2.5, y - 2, 1.6, '#e4d9bd'); disc(g, x - 3, y + 2.5, 1.2, '#e4d9bd');
    for (let i = 0; i < 4; i++) {
      const span = W + 120, cx = ((hash(i + 40) * span + t * (2.2 + i * 0.8)) % span) - 60, cy = 22 + i * 13 + hash(i + 41) * 8;
      for (let k = 0; k < 5; k++) disc(g, cx + k * 9 - 18, cy + Math.sin(k * 1.7) * 2, 7 + 3 * Math.sin(k + i), 'rgba(24,18,44,0.42)');
    }
  }

  // Tour Eiffel en silhouette : scintillement doré et phare qui tourne.
  function eiffel(g, t) {
    const c = '#120e24', X = 252;
    g.fillStyle = c; g.fillRect(X - 0.5, 30, 1, 12);
    poly(g, [[X - 1.3, 42], [X + 1.3, 42], [X + 4, 82], [X - 4, 82]], c);
    g.fillRect(X - 6, 82, 12, 2);
    poly(g, [[X - 4.5, 84], [X + 4.5, 84], [X + 8, 104], [X - 8, 104]], c);
    g.fillRect(X - 11, 104, 22, 2.5);
    g.beginPath(); g.moveTo(X - 10, 106.5); g.lineTo(X + 10, 106.5); g.lineTo(X + 19, 134); g.lineTo(X + 12, 134);
    g.quadraticCurveTo(X, 112, X - 12, 134); g.lineTo(X - 19, 134); g.closePath(); g.fillStyle = c; g.fill();
    g.strokeStyle = 'rgba(255,200,120,0.34)'; g.lineWidth = 0.45; g.beginPath(); // treillis à l'éclairage doré
    for (let y = 46; y < 132; y += 5) { const hw = y < 82 ? 1.3 + (y - 42) * 0.067 : y < 104 ? 4.5 + (y - 84) * 0.175 : 10 + (y - 106) * 0.32; g.moveTo(X - hw, y); g.lineTo(X + hw, y + 5); g.moveTo(X + hw, y); g.lineTo(X - hw, y + 5); }
    g.stroke();
    for (let i = 0; i < 26; i++) { // scintillement
      if (Math.sin(t * 7 + i * 5.3) < 0.55) continue;
      const y = 40 + hash(i + 60) * 92, hw = y < 82 ? 1.3 + (y - 42) * 0.067 : y < 104 ? 4.5 + (y - 84) * 0.175 : 10 + (y - 106) * 0.32;
      g.fillStyle = '#ffe9a8'; g.fillRect(X + (hash(i + 61) * 2 - 1) * hw, y, 0.8, 0.8);
    }
    const a = t * 1.1, cs = Math.cos(a), len = 150 * cs; // phare
    g.fillStyle = `rgba(255,236,170,${(0.1 + 0.12 * Math.abs(cs)).toFixed(3)})`;
    g.beginPath(); g.moveTo(X, 33); g.lineTo(X + len, 33 - 7 - 4 * Math.abs(cs)); g.lineTo(X + len, 33 + 7 + 4 * Math.abs(cs)); g.closePath(); g.fill();
    disc(g, X, 33, 1.6, '#fff4cf');
  }

  // Rangée d'immeubles : corps, comble mansardé en zinc, souches de cheminée, fenêtres allumées.
  function rooftops(g, t, o) {
    let x = o.x0, i = o.seed;
    while (x < W + 10) {
      const w = o.wMin + hash(i) * o.wVar, top = o.top + hash(i + 0.5) * o.hVar, roof = 6 + hash(i + 0.7) * 5;
      g.fillStyle = o.body; g.fillRect(x, top + roof, w, H - top - roof);
      poly(g, [[x - 0.5, top + roof], [x + w + 0.5, top + roof], [x + w - 3, top], [x + 3, top]], o.roof);
      g.fillStyle = o.edge; g.fillRect(x + 3, top, w - 6, 0.6); // faîte mouillé qui accroche la lune
      for (let k = 0; k < 1 + Math.floor(hash(i + 0.9) * 3); k++) { // souches et pots
        const cx = x + 4 + hash(i + k + 0.3) * (w - 10);
        g.fillStyle = o.body; g.fillRect(cx, top - 4, 4, 5);
        g.fillStyle = o.roof; g.fillRect(cx + 0.5, top - 5.5, 1, 1.6); g.fillRect(cx + 2.5, top - 5.5, 1, 1.6);
      }
      if (o.dormer) for (let d = x + 5; d < x + w - 6; d += 8) { // lucarnes
        const on = hash(i * 3 + d) > 0.55;
        poly(g, [[d - 0.5, top + 4], [d + 2, top + 1.6], [d + 4.5, top + 4]], o.roof);
        g.fillStyle = on ? 'rgba(255,200,110,0.85)' : o.body; g.fillRect(d, top + 4, 4, 3.5);
      }
      for (let r = 0; top + roof + 4 + r * 7 < H; r++) for (let c = 0; 3 + c * 6 < w - 3; c++) { // fenêtres
        const n = i * 31 + r * 7 + c, on = hash(n) > o.lit && Math.floor(t / 3 + hash(n + 9) * 20) % 11 !== 0;
        if (!on) continue;
        g.fillStyle = hash(n + 2) > 0.7 ? `rgba(255,236,190,${o.wa})` : `rgba(255,186,92,${o.wa})`;
        g.fillRect(x + 3 + c * 6, top + roof + 4 + r * 7, o.ww, o.wh);
      }
      x += w + (hash(i + 0.2) > 0.75 ? 2 : 0); i++;
    }
  }

  // Les deux chattes assises sur un faîte, de dos à la ville : queues qui ondulent, yeux qui clignent.
  function cat(g, x, y, s, t, ph) {
    const c = '#050409';
    disc(g, x, y - 5 * s, 5.2 * s, c); disc(g, x, y - 2.5 * s, 5.8 * s, c);
    disc(g, x + 0.6 * s, y - 11.5 * s, 3.4 * s, c);
    poly(g, [[x - 2.6 * s, y - 13 * s], [x - 2.2 * s, y - 17.5 * s], [x - 0.2 * s, y - 14.2 * s]], c);
    poly(g, [[x + 1.4 * s, y - 14.2 * s], [x + 3.4 * s, y - 17.5 * s], [x + 3.8 * s, y - 13 * s]], c);
    const sw = Math.sin(t * 1.6 + ph) * 4 * s;
    g.strokeStyle = c; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x + 4 * s, y - 1 * s);
    g.quadraticCurveTo(x + 11 * s, y - 1 * s, x + 10 * s + sw, y - 9 * s); g.stroke();
    if ((t + ph) % 4.3 > 0.15) { g.fillStyle = '#ffe27a'; g.fillRect(x - 1.1 * s, y - 12 * s, 0.7 * s, 0.7 * s); g.fillRect(x + 1.7 * s, y - 12 * s, 0.7 * s, 0.7 * s); }
  }

  // Métro aérien sur son viaduc : la rame éclairée traverse l'écran toutes les 9 s.
  function viaduct(g, t) {
    const y = 160, c = '#0a0814';
    const p = (t % 9) / 9, x = -150 + p * (W + 300), len = 118;
    g.fillStyle = 'rgba(255,226,150,0.07)'; g.fillRect(x - 20, y - 20, len + 40, 24); // halo de la rame
    g.fillStyle = '#1a1526'; g.fillRect(x, y - 11, len, 10.5);
    for (let k = 0; k < len - 4; k += 6) { g.fillStyle = (k % 30 === 0) ? '#0d0a16' : 'rgba(255,238,190,0.9)'; g.fillRect(x + 2 + k, y - 9, 4, 4); }
    g.fillStyle = '#ffeec0'; g.fillRect(x + len - 1, y - 4, 1.2, 1.2); // phare
    g.fillStyle = c; g.fillRect(0, y, W, 3.5);
    for (let px = 6; px < W; px += 34) {
      g.fillRect(px, y + 3, 4, H - y);
      g.beginPath(); g.moveTo(px + 4, y + 3); g.quadraticCurveTo(px + 19, y + 12, px + 34, y + 3); g.lineTo(px + 34, y + 3.5); g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(160,150,200,0.25)'; g.fillRect(0, y - 0.6, W, 0.6);
  }

  // Pluie fine en biais.
  function rain(g, t) {
    g.strokeStyle = 'rgba(176,196,255,0.32)'; g.lineWidth = 0.5; g.beginPath();
    for (let i = 0; i < 110; i++) {
      const sp = 170 + hash(i + 200) * 70, y = ((hash(i + 300) * (H + 30) + t * sp) % (H + 30)) - 15, x = ((hash(i + 400) * (W + 60) - y * 0.22) % (W + 60) + W + 60) % (W + 60) - 30;
      g.moveTo(x, y); g.lineTo(x - 2.2, y + 9);
    }
    g.stroke();
  }

  function finish(g, t) {
    const v = g.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H / 2, W * 0.62); // vignettage
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    const f = Math.floor(t * 24); // grain, renouvelé 24 fois par seconde
    for (let i = 0; i < 260; i++) { g.fillStyle = hash(f * 7.1 + i) > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)'; g.fillRect(hash(f + i * 1.3) * W, hash(f * 3.7 + i * 2.1) * H, 0.6, 0.6); }
    const a = 1 - Math.min(1, Math.max(0, t / SX.lancement.fondu)); // fondu d'ouverture
    if (a > 0) { g.fillStyle = `rgba(0,0,0,${a.toFixed(3)})`; g.fillRect(0, 0, W, H); }
  }

  SX.lancement = {
    fondu: 1.6, // durée du fondu d'ouverture (s)
    draw(g, t) {
      t = Math.max(0, t);
      sky(g, t); moon(g, t); eiffel(g, t);
      rooftops(g, t, { x0: -6, seed: 1, top: 112, hVar: 12, wMin: 14, wVar: 16, body: '#1b1631', roof: '#231e3c', edge: 'rgba(150,150,200,0.35)', lit: 0.8, wa: 0.55, ww: 1.4, wh: 2, dormer: false });
      rooftops(g, t, { x0: -10, seed: 50, top: 132, hVar: 14, wMin: 26, wVar: 24, body: '#0d0a18', roof: '#16132a', edge: 'rgba(170,175,220,0.45)', lit: 0.72, wa: 0.85, ww: 2, wh: 3, dormer: true });
      g.fillStyle = '#0d0a18'; g.fillRect(72, 138, 48, H - 138); // immeuble des chattes, faîte à y = 132
      poly(g, [[71, 138], [121, 138], [116, 132], [76, 132]], '#16132a');
      g.fillStyle = 'rgba(170,175,220,0.45)'; g.fillRect(76, 132, 40, 0.6);
      cat(g, 92, 132, 1, t, 0); cat(g, 104, 132, 0.68, t, 2.1); // Bridget et Bébé
      viaduct(g, t); rain(g, t); finish(g, t);
    },
  };
})(globalThis.SX);
