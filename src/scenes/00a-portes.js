// Plan 0 a — Les portes (3 s) : gros plan sur une porte de la rame qui s'ouvre (deux vantaux coulissants) ;
// derrière, l'intérieur éclairé et des voyageurs en silhouettes très sombres.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const face = (verts, c, e) => ({ verts, faces: [{ i: verts.map((_, k) => k), c, e }] });
  const CAISSE = '#7fa79a', VANTAIL = '#9cbfb2', VITRE = '#2a3236';

  // Ouverture des vantaux, de 0 (fermés) à 1 (ouverts), entre 0,6 et 2 s.
  SX.portesOuverture = (t) => ease((t - 0.6) / 1.4);

  let VOY = null;
  SX.portesVoyageurs = () => {
    if (VOY) return VOY;
    const dark = (m) => ({ verts: m.verts, faces: m.faces.map((f) => ({ ...f, c: '#121316' })) });
    VOY = P.merge(...[[-0.9, -2.2, 0.3, 11], [0.5, -2.6, -0.4, 23], [1.6, -1.6, 2.6, 37], [-1.9, -2.8, 1.4, 5]]
      .map(([x, z, ry, seed]) => P.transform(dark(M.person(seed)), { ry, t: [x, 0, z] })));
    return VOY;
  };

  let FIXE = null;
  function fixe() {
    if (FIXE) return FIXE;
    FIXE = {
      interieur: P.merge(
        face([[-4, 0, -3.6], [4, 0, -3.6], [4, 2.4, -3.6], [-4, 2.4, -3.6]], '#d8cfae', true), // paroi du fond éclairée
        face([[-4, 0, 0], [4, 0, 0], [4, 0, -3.6], [-4, 0, -3.6]], '#4a4640'),
        face([[-4, 2.4, -3.6], [4, 2.4, -3.6], [4, 2.4, 0], [-4, 2.4, 0]], '#fff4d0', true),
        P.box([0.9, 0, -1.6], [0.98, 2.4, -1.52], '#c9c9c9')), // barre de maintien
      caisse: P.merge(
        face([[-4, -0.6, 0.02], [-0.8, -0.6, 0.02], [-0.8, 2.5, 0.02], [-4, 2.5, 0.02]], CAISSE),
        face([[0.8, -0.6, 0.02], [4, -0.6, 0.02], [4, 2.5, 0.02], [0.8, 2.5, 0.02]], CAISSE),
        face([[-4, 2.1, 0.02], [4, 2.1, 0.02], [4, 3.2, 0.02], [-4, 3.2, 0.02]], CAISSE),
        face([[-3.4, 1.0, 0.03], [-1.4, 1.0, 0.03], [-1.4, 1.9, 0.03], [-3.4, 1.9, 0.03]], VITRE),
        face([[1.4, 1.0, 0.03], [3.4, 1.0, 0.03], [3.4, 1.9, 0.03], [1.4, 1.9, 0.03]], VITRE),
        face([[-4, 0.55, 0.03], [-0.8, 0.55, 0.03], [-0.8, 0.62, 0.03], [-4, 0.62, 0.03]], '#e9ecea'),
        face([[0.8, 0.55, 0.03], [4, 0.55, 0.03], [4, 0.62, 0.03], [0.8, 0.62, 0.03]], '#e9ecea')),
    };
    return FIXE;
  }

  function vantail(sd, open) { // sd = −1 (gauche) ou 1 (droite) ; coulisse vers l'extérieur
    const x0 = sd < 0 ? -0.8 : 0, x = x0 + sd * 0.8 * open, w = 0.8;
    return P.merge(
      face([[x, 0, -0.06], [x + w, 0, -0.06], [x + w, 2.1, -0.06], [x, 2.1, -0.06]], VANTAIL),
      face([[x + 0.15, 1.0, -0.05], [x + w - 0.15, 1.0, -0.05], [x + w - 0.15, 1.85, -0.05], [x + 0.15, 1.85, -0.05]], VITRE),
      face([[x + (sd < 0 ? w - 0.12 : 0.05), 0.9, -0.04], [x + (sd < 0 ? w - 0.05 : 0.12), 0.9, -0.04], [x + (sd < 0 ? w - 0.05 : 0.12), 1.1, -0.04], [x + (sd < 0 ? w - 0.12 : 0.05), 1.1, -0.04]], '#c9c9c9'));
  }

  SX.defineScene({
    id: 'portes', order: 0.25, duration: 3,
    draw(g, t, api) {
      g.fillStyle = '#08080b'; g.fillRect(0, 0, SX.W, SX.H);
      const o = SX.portesOuverture(t), f = fixe();
      const cam = P.camera([0.25, 1.15, 3.4 - 0.4 * ease(t / 3)], [0, 1.0, -1], 60);
      const ro = { light: [0.2, 0.7, 0.7], ambient: 0.35, fog: '#08080b', fogFar: 30 };
      P.render(g, [f.interieur, SX.portesVoyageurs()], cam, ro); // l'intérieur, vu par l'ouverture
      P.render(g, [vantail(-1, o), vantail(1, o)], cam, ro); // les vantaux glissent derrière la caisse
      P.render(g, [f.caisse], cam, ro);
      if (!api.still && t >= 0.5 && !api.fired.has('portes')) { api.fired.add('portes'); api.audio.sfx('portes'); }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
