// Tour Eiffel en 3D (src/scenes/eiffel.js) : proportions réelles, treillis ajouré, galeries éclairées, budget de faces.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = globalThis.SX || {};
require('../tools/load.js')();
const P = SX.P3;

const ctx = () => {
  const calls = { rect: 0, fill: 0 };
  return { calls, g: { fillRect() { calls.rect++; }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() { calls.fill++; } } };
};

test('tour Eiffel : 330 m, posée au sol, centrée, base de 125 m, en cache', () => {
  const E = SX.eiffelTour(), xs = E.verts.map((v) => v[0]), ys = E.verts.map((v) => v[1]), zs = E.verts.map((v) => v[2]);
  assert.ok(Math.abs(Math.max(...ys) - 330) < 0.5 && Math.min(...ys) === 0, '330 m, pieds à y = 0');
  const base = E.verts.filter((v) => v[1] < 0.5);
  const larg = Math.max(...base.map((v) => v[0])) - Math.min(...base.map((v) => v[0]));
  assert.ok(larg > 120 && larg < 130, `base : ${larg.toFixed(1)} m`);
  assert.ok(Math.abs(Math.max(...xs) + Math.min(...xs)) < 1 && Math.abs(Math.max(...zs) + Math.min(...zs)) < 1, 'centrée');
  assert.strictEqual(SX.eiffelTour(), E, 'mise en cache');
  const T = SX.eiffelTour({ pos: [-90, 0, -2000] });
  assert.ok(Math.abs(Math.min(...T.verts.map((v) => v[2])) - (-2000 - 63)) < 2, 'déplacée par pos');
});

test('tour Eiffel : profil en courbe exponentielle (1er étage 57 m, 2e 116 m, 3e 276 m)', () => {
  const d = SX.eiffelDemi;
  assert.ok(Math.abs(d(0) - 62.5) < 0.1);
  assert.ok(d(57) > 33 && d(57) < 38, '1er étage : environ 70 m de côté');
  assert.ok(d(116) > 19 && d(116) < 22, '2e étage : environ 41 m');
  assert.ok(d(276) > 4 && d(276) < 7, '3e étage');
  for (let y = 0; y < 300; y += 5) assert.ok(d(y + 5) < d(y), `profil décroissant à ${y} m`);
  // concave : la pente s'adoucit en montant
  assert.ok(d(0) - d(30) > d(150) - d(180));
  // les étages portent des plates-formes : des faces horizontales près de 57, 116 et 276 m
  const E = SX.eiffelTour();
  for (const h of [57, 116, 276]) assert.ok(E.faces.some((f) => f.i.every((k) => Math.abs(E.verts[k][1] - h) < 0.01)), `plancher à ${h} m`);
});

test('tour Eiffel : treillis ajouré (barres fines), arches, galeries éclairées, couleur bronze', () => {
  const E = SX.eiffelTour();
  const rub = E.faces.filter((f) => f.ci === undefined && !f.e);
  assert.ok(rub.length >= 500, `${rub.length} barres de treillis`);
  // à mi-hauteur du 1er étage, le centre de la tour est vide (piliers séparés) : aucune face ne le traverse
  const centre = E.faces.filter((f) => f.i.every((k) => Math.abs(E.verts[k][0]) < 15 && Math.abs(E.verts[k][2]) < 15 && E.verts[k][1] > 10 && E.verts[k][1] < 45));
  assert.strictEqual(centre.length, 0, 'piliers à jour au-dessus du sol');
  // arches : barres au milieu de chaque face, entre 40 et 52 m (clef de voûte)
  for (const [ax, az] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    assert.ok(E.faces.some((f) => f.i.every((k) => { const [x, y, z] = E.verts[k]; return Math.abs(ax ? z : x) < 8 && (ax ? x * ax : z * az) > 30 && y > 38 && y < 52; })), `arche ${ax},${az}`);
  }
  const lit = E.faces.filter((f) => f.e);
  assert.ok(lit.length >= 40, `${lit.length} vitres éclairées`);
  for (const h of [57, 116, 276]) assert.ok(lit.some((f) => f.i.some((k) => Math.abs(E.verts[k][1] - h - 3) < 3)), `galerie éclairée à ${h} m`);
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [r, g, b] = rgb(E.faces[0].c);
  assert.ok(r > g && g > b, 'brun-bronze');
  assert.ok(SX.eiffelTour({ lit: false }).faces.every((f) => !f.e), 'éteinte sur demande');
});

test('tour Eiffel : au plus 900 faces, et pas plus de 900 dessinées de près', () => {
  const E = SX.eiffelTour();
  assert.ok(E.faces.length <= 900, `${E.faces.length} faces`);
  const { g } = ctx();
  g.fill = () => {};
  SX.facesDrawn = 0;
  P.render(g, [E], P.camera([0, 40, 420], [0, 150, 0], 60));
  assert.ok(SX.facesDrawn > 300 && SX.facesDrawn <= 900, `${SX.facesDrawn} faces dessinées`);
});

test('tour Eiffel : scintillement déterministe, qui change dans le temps, et phare tournant', () => {
  const a = SX.eiffelEtincelles(1.0), b = SX.eiffelEtincelles(1.1);
  assert.ok(a.length >= 15, `${a.length} étincelles`);
  assert.notDeepStrictEqual(a, b);
  assert.deepStrictEqual(a, SX.eiffelEtincelles(1.0));
  for (const [y, u] of a) {
    assert.ok(y > 0 && y < 300 && Math.abs(u) <= 1);
    if (y < 110) assert.ok(Math.abs(u) > 0.5, `étincelle dans le vide entre les piliers (${y.toFixed(0)} m)`);
  }
  const pos = [-90, 0, -2000], cam = P.camera([0, 38, 40], [-90, 150, -2000], 50);
  const s = ctx();
  const n = SX.eiffel.scintille(s.g, cam, 1.0, pos);
  assert.ok(n >= 10 && s.calls.rect >= n, `${n} étincelles dessinées`);
  const p = ctx();
  assert.strictEqual(SX.eiffelPhare(p.g, cam, 1.0, pos), true);
  assert.ok(p.calls.fill >= 1, 'faisceau dessiné');
  assert.strictEqual(SX.eiffelPhare(p.g, P.camera([0, 38, -4000], [0, 38, -5000], 50), 1.0, pos), false, 'phare derrière la caméra');
});
