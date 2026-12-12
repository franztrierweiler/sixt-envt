// Pont de briques sur la Garonne (src/scenes/10-toulouse.js) : arches, voussoirs, oculi, avant-becs, appareil, budget.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = globalThis.SX || {};
require('../tools/load.js')();
const P = SX.P3, T = SX.TOULOUSE_PONT, C = SX.toulouseFaces.couleurs;
const sc = SX.scenes.find((s) => s.id === 'toulouse');
const api = { still: true, fired: new Set(), audio: { sfx() {} }, particles: { clear() {} }, assets: {} };
const ctx = () => {
  const n = { lines: 0, fills: 0, strokes: 0 };
  const g = { n, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() { n.lines++; }, closePath() {}, arc() {}, fill() { n.fills++; }, stroke() { n.strokes++; }, save() {}, restore() {}, fillText() {}, measureText: () => ({ width: 0 }) };
  return g;
};

test('Garonne : au plus 4 000 faces par image, sans état (même image pour le même instant)', () => {
  for (let t = 0; t <= 7; t += 0.25) {
    SX.facesDrawn = 0; sc.draw(ctx(), t, api); const n = SX.facesDrawn;
    assert.ok(n <= 4000 && n > 1500, `${t} s : ${n} faces`);
    SX.facesDrawn = 0; sc.draw(ctx(), t, api);
    assert.strictEqual(SX.facesDrawn, n, `${t} s : même nombre de faces`);
  }
});

test('Garonne : arches en anse de panier, voussoirs alternant brique et pierre, clef de pierre, bandeau', () => {
  assert.ok(T.NV % 2 === 1, 'nombre impair de voussoirs : une clef au milieu');
  assert.ok(T.CLEF - T.NAISS < T.DEMI * 0.6, 'arche surbaissée (anse de panier)');
  assert.ok(T.CLEF + T.TV + T.TB < T.DENT, 'extrados sous les denticules de la corniche');
  const tr = SX.toulouseTroncons()[3], cols = tr.anneau.faces.map((f) => f.c);
  assert.ok(cols.includes(C.PIERRE) && cols.includes(C.BRIQUE2), 'brique et pierre dans l\'anneau');
  // voussoirs d'égale largeur sur une anse de panier à trois centres (raccord tangent), et qui alternent
  const vous = tr.voussoirs, A = T.ANSE, L = (u0, u1) => Math.hypot(...[0, 1].map((k) => T.arc(0, u1, 0)[k] - T.arc(0, u0, 0)[k]));
  assert.ok(A.r > 0 && A.R > A.r, 'petits arcs aux naissances, grand arc au milieu');
  for (const u of [A.L1 / A.L, (A.L1 + A.L2) / A.L]) assert.ok(L(u - 1e-4, u + 1e-4) < 3e-4 * A.L, 'arcs raccordés');
  assert.ok(Math.abs(L(0, 1 / T.NV) - L(0.5 - 0.5 / T.NV, 0.5 + 0.5 / T.NV)) < 0.05, 'voussoirs de même largeur aux naissances et à la clef');
  assert.strictEqual(vous.length, T.NV);
  for (let i = 1; i < vous.length; i++) assert.notStrictEqual(vous[i], vous[i - 1], `voussoirs ${i - 1} et ${i}`);
  assert.strictEqual(vous[(T.NV - 1) / 2], C.PIERRE, 'clef de pierre');
});

test('Garonne : oculi au-dessus des piles, cerclés de briques rayonnantes, sans toucher les arches', () => {
  const tr = SX.toulouseTroncons()[3], f = SX.toulouseFaces.parement(tr);
  assert.ok(tr.detail.faces.filter((x) => x.c === C.PIERRE || x.c === C.BRIQUE).length >= 16, 'couronne de briques et claveaux');
  for (let y = T.OC - T.OR2; y <= T.OC + T.OR2; y += 0.05) {
    const demi = Math.sqrt(Math.max(0, T.OR2 ** 2 - (y - T.OC) ** 2)), bord = f.uc - f.trou(y) - tr.p;
    assert.ok(bord > demi, `à y = ${y.toFixed(2)} : oculus ${demi.toFixed(2)}, arche à ${bord.toFixed(2)}`);
  }
  assert.strictEqual(f.trou(T.NAISS - 0.1), T.DEMI, 'sous la naissance, l\'ouverture entre les piles');
  assert.strictEqual(f.trou(T.DENT), 0, 'au-dessus de l\'extrados, plein mur');
});

test('Garonne : avant-becs en assises de brique et de pierre, coiffés de pierre', () => {
  const cols = SX.toulouseTroncons()[2].detail.faces.map((f) => f.c);
  assert.ok(cols.includes(C.PIERRE2) && cols.includes(C.BRIQUE2));
  const pan = SX.toulouseFaces.pansBec(T.piles[2]);
  assert.ok(pan.length === 2 && pan.every((f) => f.pierre(-6.7) && !f.pierre(-7)), 'assise de pierre au-dessus de l\'eau');
});

test('Garonne : appareil de briques dessiné sur le parement, plus fin de près, absent de très loin', () => {
  const tr = SX.toulouseTroncons()[3], f = SX.toulouseFaces.parement(tr);
  const pres = SX.toulouseAppareil(ctx(), SX.toulouseCamera(6), f, 160), loin = SX.toulouseAppareil(ctx(), P.camera([0, 6, 400], [0, -3, 0], 58), f, 160);
  assert.ok(pres > 250, `${pres} joints de près`);
  assert.ok(loin < pres / 4, `${loin} joints de loin`);
  assert.strictEqual(SX.toulouseAppareil(ctx(), P.camera([0, 6, 4000], [0, -3, 0], 58), f, 160), 0, 'rien à 4 km');
  assert.ok(SX.toulouseFaces.murs.length >= 10, 'murs de quai appareillés');
});

test('Garonne : reflets du pont dans l\'eau, sous la surface', () => {
  for (const tr of SX.toulouseTroncons()) {
    assert.ok(tr.reflet.faces.length > 20);
    assert.ok(tr.reflet.verts.every((v) => v[1] >= T.WY - 0.31), 'la silhouette est au-dessus de l\'eau avant d\'être retournée');
  }
});
