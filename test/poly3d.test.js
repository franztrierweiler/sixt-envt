// Moteur 3D à facettes : projection, primitives, rendu.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
require('../src/core.js');
require('../src/poly3d.js');
const P = SX.P3;
const noop = () => {};
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : noop), set: (o, k, v) => { o[k] = v; return true; } });

test('project : un point devant la caméra tombe dans l\'écran, un point derrière est écarté', () => {
  const cam = P.camera([0, 0, -5], [0, 0, 0]);
  const q = P.project([0, 0, 0], cam);
  assert.ok(q && Math.abs(q[0] - SX.W / 2) < 1e-6 && Math.abs(q[1] - SX.H / 2) < 1e-6);
  assert.strictEqual(P.project([0, 0, -10], cam), null);
});

test('box : 6 faces et 9 sommets (centre compris)', () => {
  const b = P.box([0, 0, 0], [1, 1, 1], '#ffffff');
  assert.strictEqual(b.faces.length, 6);
  assert.strictEqual(b.verts.length, 9);
});

test('sphere à 8 méridiens : 32 faces', () => {
  assert.strictEqual(P.sphere([0, 0, 0], 1, '#ffffff', 8).faces.length, 32);
});

test('cyl : tronc de cône fermé, 10 pans + 2 bouchons', () => {
  assert.strictEqual(P.cyl(0, 0, 1, 0.5, 0, 2, '#ffffff').faces.length, 12);
});

test('render d\'un cube vu de face : 1 à 3 faces dessinées, compteur cumulé', () => {
  SX.facesDrawn = 0;
  const n = P.render(ctx, [P.box([-1, -1, -1], [1, 1, 1], '#808080')], P.camera([0, 0, -6], [0, 0, 0]));
  assert.ok(n >= 1 && n <= 3, `faces : ${n}`);
  assert.strictEqual(SX.facesDrawn, n);
});

test('projection sans miroir : regardant vers −z, +x est à droite de l\'écran', () => {
  const cam = SX.P3.camera([0, 0, 0], [0, 0, -10], 60);
  assert.ok(SX.P3.project([2, 0, -10], cam)[0] > SX.W / 2);
  const cam2 = SX.P3.camera([0, 0, 0], [10, 0, 0], 60); // regardant vers +x, −z est à gauche
  assert.ok(SX.P3.project([10, 0, -2], cam2)[0] < SX.W / 2);
});

test('faces de même couleur superposées, parcourues en sens contraires : aucun trou (même sens à l\'écran)', () => {
  const sq = (z, rev) => { const v = [[-1, -1, z], [1, -1, z], [1, 1, z], [-1, 1, z]]; return { verts: rev ? v.reverse() : v, faces: [{ i: [0, 1, 2, 3], c: '#808080' }] }; };
  const subs = []; let cur = null;
  const g = { set fillStyle(v) {}, beginPath() {}, moveTo(x, y) { cur = [[x, y]]; subs.push(cur); }, lineTo(x, y) { cur.push([x, y]); }, closePath() {}, fill() {} };
  SX.P3.render(g, [sq(-5, false), sq(-6, true)], SX.P3.camera([0, 0, 0], [0, 0, -1], 60), {});
  const area = (p) => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0);
  assert.strictEqual(subs.length, 2);
  assert.strictEqual(Math.sign(area(subs[0])), Math.sign(area(subs[1])));
});

test('brouillard : un maillage qui passe derrière la caméra et se perd au loin reste dessiné', () => {
  const floor = { verts: [[-1, -1, -2], [1, -1, -2], [1, -1, -5], [-1, -1, -5]], faces: [{ i: [0, 1, 2, 3], c: '#808080' }] };
  const g = { set fillStyle(v) {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {} };
  const n = SX.P3.render(g, [SX.P3.merge(floor, { verts: [[0, 0, -150], [0, 0, 15]], faces: [] })], SX.P3.camera([0, 0, 0], [0, 0, -1], 60), { fog: '#000000', fogFar: 40 });
  assert.ok(n >= 1, `${n} face(s)`);
});

test('sphère : chaque face pointe vers des sommets existants, n pair ou impair', () => {
  for (let n = 4; n <= 12; n++) {
    const s = SX.P3.sphere([0, 0, 0], 1, '#fff', n);
    assert.ok(s.faces.every((f) => f.i.every((k) => s.verts[k])), `n = ${n}`);
    assert.ok(s.verts.every((v) => Math.abs(Math.hypot(...v) - 1) < 1e-9 || v.every((c) => c === 0)), `n = ${n} : sommets sur la sphère`);
  }
});
