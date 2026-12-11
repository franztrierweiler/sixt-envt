// Texte en perspective (inscriptions sur les façades et l'enseigne du métro).
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
require('../src/text.js');


test('texte en perspective : chaque lettre suit le plan (une transformation par lettre, de plus en plus petite au loin)', () => {
  const T = [], g = { save() {}, restore() {}, measureText: () => ({ width: 5 }), fillText() {}, transform: (...a) => T.push(a) };
  const map = (u, v) => [100 + u * 40 / (1 + u * 0.5), 50 + v * 10 / (1 + u * 0.5)]; // plan fuyant vers la droite
  SX.textPlane(g, 'METROPOLITAIN', map, { color: '#2c4a35' });
  assert.strictEqual(T.length, 13);
  assert.ok(T[12][3] < T[0][3], 'lettres plus petites au loin');
  assert.ok(T[12][4] > T[0][4], 'de gauche à droite');
});
