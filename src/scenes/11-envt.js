// Plan 11 — L'ENVT (9 s) : le logo de l'école apparaît en pixels ; rentrée dans l'amphi ; TP en élevage (une vache
// outrée se retourne, Nash court) ; intégration : la famille de l'ENVT saute de joie sous les confettis.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const LIGHT = { light: [-0.4, 0.8, 0.6], ambient: 0.6 };

  function logo(g, t) { // dévoilé colonne par colonne
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, SX.W, SX.H);
    const L = SX.LOGO_ENVT, k = 4, w = L.map[0].length * k, x0 = Math.round((SX.W - w) / 2), y0 = Math.round((SX.H - L.map.length * k) / 2);
    const cols = Math.floor(ease((t - 0.15) / 0.7) * L.map[0].length);
    L.map.forEach((row, y) => { for (let x = 0; x < cols; x++) { const c = row[x]; if (c !== '.') { g.fillStyle = L.pal[c]; g.fillRect(x0 + x * k, y0 + y * k, k, k); } } });
  }

  // Amphithéâtre : gradins vus de l'estrade, étudiants (silhouettes génériques), Sixtine au premier rang.
  // Rendu rang par rang, du fond vers l'avant : gradin, étudiants, puis le pupitre qui leur cache les jambes.
  const MUR = P.box([-6, 0, -6.5], [6, 4, -6.4], '#c99c66');
  const rowY = (r) => 0.3 + r * 0.35, rowZ = (r) => -1 - r * 1.1;
  const GRADIN = [0, 1, 2, 3].map((r) => P.box([-5, 0, rowZ(r)], [5, rowY(r), rowZ(r) - 1.1], '#8a5a34'));
  const PUPITRE = [0, 1, 2, 3].map((r) => P.merge(P.box([-5, rowY(r), rowZ(r) + 0.02], [5, rowY(r) + 0.5, rowZ(r) - 0.03], '#6e4626'),
    P.box([-5, rowY(r) + 0.5, rowZ(r) + 0.05], [5, rowY(r) + 0.54, rowZ(r) - 0.35], '#b07a48')));
  function amphi(g, t) {
    g.fillStyle = '#b98b57'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = P.camera([0.3 * Math.sin(t * 0.5), 1.9, 4], [0, 1.2, -2.5], 50);
    P.render(g, [MUR], cam, LIGHT);
    for (let r = 3; r >= 0; r--) {
      const people = [];
      for (let i = 0; i < 7; i++) {
        if (r === 0 && i === 3) continue; // la place de Sixtine
        people.push(P.transform(M.person(r * 7 + i + 40), { s: 0.95, t: [-3.6 + i * 1.2 + (r % 2) * 0.4, rowY(r) - 0.55, rowZ(r) - 0.7] }));
      }
      if (r === 0) people.push(P.transform(M.sixtine({ outfit: 'sweat', conf: 1 }), { t: [0, rowY(0) - 0.6, rowZ(0) - 0.6] }));
      for (const m of [GRADIN[r], people, PUPITRE[r]]) P.render(g, Array.isArray(m) ? m : [m], cam, LIGHT);
    }
  }

  // Élevage : prairie, clôture, vache outrée, Nash qui court autour de Sixtine.
  const PRE = P.merge(P.box([-12, -0.05, -12], [12, 0, 2], '#6fae4a'), ...[-4, -2, 0, 2, 4].map((x) => P.box([x - 0.06, 0, -3], [x + 0.06, 1.1, -2.88], '#8a6a48')),
    P.box([-5, 0.8, -3], [5, 0.9, -2.9], '#8a6a48'), P.box([-5, 0.4, -3], [5, 0.5, -2.9], '#8a6a48'), P.box([-12, 0, -14], [12, 6, -13.9], '#a9cdea'));
  function elevage(g, t, api) {
    g.fillStyle = '#a9cdea'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = P.camera([0.5, 1.6, 4.5], [0, 0.9, -1], 50), a = t * 2.2;
    const turn = ease((t - 0.5) / 0.3) * -1.1;
    P.render(g, [PRE], cam, LIGHT);
    P.render(g, [P.transform(M.cow(turn), { ry: Math.PI / 2, t: [-1.4, 0, -1.6] }),
      P.transform(M.sixtine({ outfit: 'combi', conf: 1 }), { ry: -0.4, t: [0.5, 0, -0.8] }),
      P.transform(M.nash({ run: t * 12 }), { ry: -a + Math.PI, t: [0.5 + Math.cos(a) * 1.0, 0, -0.6 + Math.sin(a) * 0.6] })], cam, LIGHT);
    if (t > 0.8) { // la vache est outrée
      const q = P.project([-0.85, 1.7, -1.6], cam);
      if (q) { SX.text(g, '!', q[0], q[1] - 10, { scale: 2, align: 'center', color: '#d23a3a', shadow: '#000' }); for (const s of [-1, 1]) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(q[0] + s * (8 + (t * 20) % 6), q[1] + 6 - (t * 12) % 5, 2.5, 0, Math.PI * 2); g.fill(); } }
      cue(api, 'moo', t + 3.6, 3.6 + 0.8);
    }
    const drop = (k) => Math.round((1 - ease(k)) * -120);
    SX.photo(g, api.assets.tp, 10, 26 + drop(t / 0.35), { polaroid: true, label: SX.copy.tp, w: 48 });
    if (t > 0.9) { SX.photo(g, api.assets.nash, 226, 112 + drop((t - 0.9) / 0.35), { polaroid: true, label: SX.copy.nash, w: 84 }); cue(api, 'woof', t + 3.6, 3.6 + 1.0); }
  }

  // Intégration : cour de brique, la promo saute de joie autour de Sixtine.
  const COUR = P.merge(P.box([-10, -0.05, -10], [10, 0, 2.5], '#d8d4cc'), P.box([-10, 0, -6], [10, 5, -5.8], '#b1543d'),
    ...[-6, -3, 0, 3, 6].map((x) => P.box([x - 0.6, 1.2, -5.8], [x + 0.6, 3, -5.75], '#f4f4f2')));
  function famille(g, t) {
    g.fillStyle = '#9fc4e0'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = P.camera([0, 1.5, 5.5], [0, 1.1, 0], 50), jump = (k) => Math.max(0, Math.sin(t * 7 + k * 1.3)) * 0.25, crowd = [];
    for (let i = 0; i < 8; i++) { const x = -3.2 + i * 0.9 + (i >= 4 ? 0.9 : 0), z = -1.2 - (i % 2) * 0.6; crowd.push(P.transform(M.person(i + 90), { t: [x, jump(i), z] })); }
    crowd.push(P.transform(M.sixtine({ outfit: 'sweat', conf: 1 }), { t: [0.45, jump(9), -0.6] }));
    P.render(g, [COUR], cam, LIGHT);
    P.render(g, crowd, cam, LIGHT);
  }

  SX.defineScene({
    id: 'envt', order: 11, duration: 9,
    draw(g, t, api) {
      if (t < 1.5) logo(g, t);
      else if (t < 3.6) { amphi(g, t - 1.5); SX.caption(g, SX.copy.rentree, t - 1.5, { delay: 0.1, y: 4 }); }
      else if (t < 6.4) elevage(g, t - 3.6, api);
      else {
        const l = t - 6.4;
        famille(g, l);
        cue(api, 'famille', t, 6.45, 'win');
        const kc = 'confetti' + Math.floor(l * 8);
        if (!api.still && !api.fired.has(kc)) api.fired.add(kc), api.particles.burst(40 + SX.hash(Math.floor(l * 8)) * 240, 10, 6, { colors: ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff'], speed: 30, gravity: 40, life: 1.4 });
        SX.caption(g, SX.copy.famille, l, { delay: 0.1 });
      }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
