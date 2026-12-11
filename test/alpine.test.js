// Berlinette bleue (SX.M.alpine) et dépassement prudent de Sixtine sur le pont de la Garonne (src/scenes/10-toulouse.js).
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = globalThis.SX || {};
require('../tools/load.js')();
const P = SX.P3, M = SX.M, T = SX.TOULOUSE_PONT, A = SX.ALPINE;
const sc = SX.scenes.find((s) => s.id === 'toulouse');
const api = { still: true, fired: new Set(), audio: { sfx() {} }, particles: { clear() {} }, assets: {} };
const ctx = () => {
  const n = { text: 0 };
  return { n, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {}, fill() {}, stroke() {}, save() {}, restore() {},
    fillText() { n.text++; }, strokeText() { n.text++; }, drawImage() { n.text++; }, measureText: () => ({ width: 0 }) };
};
const bornes = (m) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const f of m.faces) for (const i of f.i) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.verts[i][k]); hi[k] = Math.max(hi[k], m.verts[i][k]); }
  return { lo, hi };
};
const caisse = (o) => P.merge(...M.alpine(o).layers.filter((l) => l.name !== 'ombre').map((l) => l.m)); // sans l'ombre au sol
// mêmes transformations que la scène
const voiture = (t) => { const a = SX.toulouseAlpine(t); return { a, m: P.transform(caisse({ lod: 0, wheel: a.wheel }), { ry: Math.PI / 2, t: [a.x, 0, a.z] }) }; };
const sixtine = (t) => {
  const ride = (m) => P.transform(m, { ry: Math.PI / 2, t: [SX.toulouseX(t), 0, 0.9] });
  return P.merge(ride(M.bike(t * 9.4)), ride(P.transform(M.sixtine({ outfit: 'chemise', pedal: t * 9, conf: 1 }), { t: [0, 0.05, -0.18] })));
};

test('berlinette : basse et compacte (4,2 m × 1,8 m × 1,25 m), roues au sol, moins de faces de loin', () => {
  const m = caisse(), b = bornes(m), long = b.hi[2] - b.lo[2], haut = b.hi[1];
  assert.ok(long > 4.1 && long < 4.3, `longueur ${long}`);
  assert.ok(haut > 1.18 && haut < 1.3, `hauteur ${haut}`);
  assert.ok(b.lo[1] >= 0 && b.lo[1] < 0.02, 'roues au sol');
  assert.ok(b.hi[0] - b.lo[0] < 2.0, `largeur avec rétroviseurs ${b.hi[0] - b.lo[0]}`);
  const n = [0, 1, 2].map((lod) => M.alpine({ lod }).faces.length);
  assert.ok(n[0] <= 1300 && n[1] < n[0] && n[2] < n[1], `faces par niveau de détail : ${n}`);
  assert.deepStrictEqual(M.alpine().layers.map((l) => l.name), ['ombre', 'habitacle', 'carrosserie', 'vitres', 'details', 'feux', 'jantes']);
});

test('berlinette : quatre phares ronds à croix lumineuse, feux arrière en X, conducteur à gauche, bleu métallisé', () => {
  const m = M.alpine(), cols = m.faces.map((f) => f.c);
  assert.strictEqual(m.layers[2].m.faces.filter((f) => f.c === '#1f5aa6').length > 100, true, 'carrosserie bleue');
  assert.ok(m.faces.filter((f) => f.c === '#ffffff' && f.e).length === 6, 'deux croix (2 × 2 barres) et deux petits feux');
  assert.ok(m.faces.filter((f) => f.c === '#ff3b30' && f.e).length === 4, 'deux X rouges à l\'arrière');
  const peau = m.layers[1].m.faces.filter((f) => f.c === '#cf9f86');
  assert.ok(peau.length > 0 && peau.every((f) => f.i.every((i) => m.layers[1].m.verts[i][0] > 0)), 'conducteur côté gauche (+x)');
  assert.ok(cols.includes('#c23b2e'), 'étriers de frein');
});

test('berlinette : ni texte, ni logo, ni écusson (rien au centre de la face avant ni de la poupe)', () => {
  const g = ctx(), cam = P.camera([-4, 1.5, 7], [0, 0.6, 0], 50), m = M.alpine({ blink: 'L', blinkOn: true });
  for (const L of m.layers) P.render(g, [L.m], cam, {});
  assert.strictEqual(g.n.text, 0, 'aucun texte dessiné');
  for (const L of m.layers.slice(4)) for (const f of L.m.faces) {
    const c = f.i.map((i) => L.m.verts[i]).reduce((s, v) => [s[0] + v[0] / f.i.length, s[1] + v[1] / f.i.length, s[2] + v[2] / f.i.length], [0, 0, 0]);
    const centre = Math.abs(c[0]) < 0.18 && c[1] > 0.53 && Math.abs(c[2]) > 1.9;
    assert.ok(!centre, `détail au centre de la face avant ou arrière : ${f.c} en ${c.map((v) => v.toFixed(2))}`);
  }
});

test('berlinette : les jantes tournent, l\'étrier et la caisse restent fixes', () => {
  const a = M.alpine({ wheel: 0 }), b = M.alpine({ wheel: 0.4 });
  const ja = a.layers[6].m.verts, jb = b.layers[6].m.verts;
  assert.ok(ja.some((v, i) => Math.hypot(v[1] - jb[i][1], v[2] - jb[i][2]) > 0.02), 'branches tournées');
  assert.deepStrictEqual(a.layers[2].m.verts, b.layers[2].m.verts, 'caisse identique');
  assert.deepStrictEqual(a.layers[5].m.verts, b.layers[5].m.verts, 'étriers et feux identiques');
});

test('Garonne : la voiture double Sixtine dans le même sens, un peu plus vite, à vitesse modérée', () => {
  for (let t = 0; t < 7; t += 0.1) {
    const v = (SX.toulouseAlpine(t + 0.1).x - SX.toulouseAlpine(t).x) / 0.1, vs = (SX.toulouseX(t + 0.1) - SX.toulouseX(t)) / 0.1;
    assert.ok(v > vs && v < vs * 2.5 && v * 3.6 <= 30, `${t.toFixed(1)} s : ${v} m/s contre ${vs} m/s`);
  }
  assert.ok(SX.toulouseAlpine(0).x < SX.toulouseX(0) - 6, 'derrière Sixtine au début');
  assert.ok(SX.toulouseAlpine(7).x > SX.toulouseX(7) + 6, 'loin devant à la fin');
});

test('Garonne : dépassement par la gauche, à plus de 1,5 m, sur la chaussée et à droite de la ligne axiale', () => {
  let cote = 0;
  for (let t = 0; t <= 7.001; t += 0.1) {
    const { m } = voiture(t), s = bornes(sixtine(t)), c = bornes(m);
    assert.ok(c.lo[2] > T.VOIE.axe, `${t.toFixed(1)} s : la voiture mord sur la voie d'en face (${c.lo[2]})`);
    assert.ok(c.hi[2] < T.VOIE.piste, `${t.toFixed(1)} s : la voiture empiète sur la piste cyclable (${c.hi[2]})`);
    if (c.hi[0] > s.lo[0] - 2 && c.lo[0] < s.hi[0] + 2) { // à hauteur de Sixtine (à 2 m près)
      cote++;
      assert.ok(c.hi[2] < s.lo[2], 'par la gauche de Sixtine (côté −z)');
      assert.ok(s.lo[2] - c.hi[2] >= 1.5, `${t.toFixed(1)} s : écart latéral ${(s.lo[2] - c.hi[2]).toFixed(2)} m`);
    }
  }
  assert.ok(cote >= 10, 'la voiture passe bien à hauteur de Sixtine');
});

test('Garonne : clignotant gauche avant de déboîter, clignotant droit, rabattement loin devant Sixtine', () => {
  const zN = SX.toulouseAlpine(0).z, zP = Math.min(...[...Array(71).keys()].map((k) => SX.toulouseAlpine(k / 10).z));
  let gauche = false, droit = false;
  for (let t = 0; t <= 7.001; t += 0.05) {
    const a = SX.toulouseAlpine(t), avant = SX.toulouseX(t) + SX.BIKE.front + SX.BIKE.R; // roue avant du vélo
    if (a.blink === 'L') { gauche = true; assert.ok(a.x + 2.1 < SX.toulouseX(t) - 1, `${t.toFixed(2)} s : clignotant gauche encore derrière`); }
    if (a.blink === 'R') droit = true;
    const ecart = (a.z - zP) / (zN - zP); // 0 en dépassement, 1 dans sa file
    if (a.x > SX.toulouseX(t) && ecart > 0.02) assert.ok(a.x - 2.1 - avant >= 5, `${t.toFixed(2)} s : rabattement à ${(a.x - 2.1 - avant).toFixed(1)} m devant le vélo`);
    if (a.x < SX.toulouseX(t) && ecart < 0.98) assert.ok(a.blink === 'L' || t > 1, 'déboîte après avoir mis le clignotant gauche');
  }
  assert.ok(gauche && droit, 'clignotants gauche puis droit');
  assert.ok(SX.toulouseAlpine(0.1).blink === 'L' && SX.toulouseAlpine(5.8).blink === 'R');
  assert.ok(Math.abs(SX.toulouseAlpine(7).z - zN) < 0.01, 'rabattue dans sa file avant la fin du plan');
});

test('Garonne : au plus 4 000 faces par image avec la voiture (pas de 0,1 s)', () => {
  let max = 0;
  for (let k = 0; k <= 70; k++) {
    SX.facesDrawn = 0; sc.draw(ctx(), k / 10, api);
    max = Math.max(max, SX.facesDrawn);
    assert.ok(SX.facesDrawn <= 4000, `${k / 10} s : ${SX.facesDrawn} faces`);
  }
  const g = ctx(), cam = SX.toulouseCamera(3.5), a = SX.toulouseAlpine(3.5);
  SX.facesDrawn = 0;
  for (const L of M.alpine({ lod: 1 }).layers) P.render(g, [P.transform(L.m, { ry: Math.PI / 2, t: [a.x, 0, a.z] })], cam, {});
  assert.ok(SX.facesDrawn > 100 && SX.facesDrawn <= 500, `voiture : ${SX.facesDrawn} faces`);
});
