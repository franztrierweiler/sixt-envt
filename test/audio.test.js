// Musique : l'ouverture est orchestrale (cordes, piano, célesta, contrebasse), pas du chiptune.
const test = require('node:test');
const assert = require('node:assert');
require('../tools/load.js')();

test('ouverture : musique de film, instruments orchestraux, tempo lent, notes valides', () => {
  const tr = SX.tracks.ouverture;
  assert.ok(tr && Array.isArray(tr.voices) && tr.voices.length >= 4);
  for (const v of tr.voices) {
    assert.ok(['strings', 'piano', 'celesta', 'bass'].includes(v.inst), v.inst);
    assert.ok(SX.parseSeq(v.seq).length > 0);
  }
  assert.ok(tr.bpm <= 90);
  assert.ok(!('wave' in tr));
});

test('le film démarre sur l\'ouverture', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
  assert.ok(/audio\.play\('ouverture'\)/.test(src));
});
