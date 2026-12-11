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

test('musique par plan : ouverture, doux, rock, electro qui accélère, lumière', () => {
  assert.strictEqual(SX.musicFor('quai'), 'ouverture');
  assert.strictEqual(SX.musicFor('janson'), 'ouverture');
  assert.strictEqual(SX.musicFor('courSup'), 'doux');
  assert.strictEqual(SX.musicFor('rentree24'), 'rock');
  assert.strictEqual(SX.musicFor('agro'), 'rock');
  assert.strictEqual(SX.musicFor('matrice'), null);
  assert.strictEqual(SX.musicFor('rentree25'), 'electro');
  assert.strictEqual(SX.musicFor('carte'), 'electro');
  assert.strictEqual(SX.musicFor('envt'), 'lumiere');
  assert.strictEqual(SX.bpmAt(SX.tracks.electro, 0, 20), 110);
  assert.strictEqual(SX.bpmAt(SX.tracks.electro, 20, 20), 140);
  assert.strictEqual(SX.bpmAt(SX.tracks.rock, 10, 20), SX.tracks.rock.bpm);
  for (const id of ['doux', 'rock', 'electro', 'lumiere']) {
    const tr = SX.tracks[id];
    for (const k of ['lead', 'bass']) if (tr[k]) SX.parseSeq(tr[k]);
    for (const v of tr.voices || []) SX.parseSeq(v.seq);
  }
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
  assert.ok(src.includes('SX.musicFor'), 'main.js change de piste selon le plan');
});
