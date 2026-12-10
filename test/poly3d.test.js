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
