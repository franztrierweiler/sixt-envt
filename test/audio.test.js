// Musique : ouverture orchestrale et inquiétante (cordes, piano, célesta, contrebasse), puis une piste par plan.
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
  assert.strictEqual(SX.musicFor('matrice'), 'electro'); // la techno commence avec les chats DJ
  assert.strictEqual(SX.musicFor('rentree25'), 'electro');
  assert.strictEqual(SX.musicFor('carte'), 'electro');
  assert.strictEqual(SX.musicFor('envt'), 'lumiere');
  assert.strictEqual(SX.bpmAt(SX.tracks.electro, 0, 30), 116);
  assert.strictEqual(SX.bpmAt(SX.tracks.electro, 30, 30), 124);
  assert.strictEqual(SX.bpmAt(SX.tracks.rock, 10, 20), SX.tracks.rock.bpm);
  for (const id of ['doux', 'rock', 'electro', 'lumiere']) {
    const tr = SX.tracks[id];
    for (const k of ['lead', 'bass']) if (tr[k]) SX.parseSeq(tr[k]);
    for (const v of tr.voices || []) SX.parseSeq(v.seq);
  }
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
  assert.ok(src.includes('SX.musicFor'), 'main.js change de piste selon le plan');
});

test('ouverture inquiétante : lente, grave, dissonances (seconde mineure et triton)', () => {
  const tr = SX.tracks.ouverture;
  assert.ok(tr.bpm <= 64, `tempo ${tr.bpm}`);
  const freqs = tr.voices.map((v) => SX.parseSeq(v.seq).filter((n) => n.f).map((n) => n.f));
  assert.ok(Math.min(...freqs.flat()) < 50, 'une pédale très grave (sous 50 Hz)');
  const semis = (a, b) => Math.round(Math.abs(12 * Math.log2(a / b))) % 12;
  const firsts = freqs.map((f) => f[0]).filter(Boolean), iv = new Set();
  for (const a of firsts) for (const b of firsts) iv.add(semis(a, b));
  assert.ok(iv.has(1) || iv.has(11), 'seconde mineure dans l\'accord d\'ouverture');
  assert.ok(iv.has(6), 'triton dans l\'accord d\'ouverture');
});

test('électro disco-funk (dans l\'esprit de Random Access Memories) : guitare funk en accords piqués, basse en octaves', () => {
  const tr = SX.tracks.electro;
  assert.ok(Array.isArray(tr.chops) && tr.chops.length === 3, 'trois voix d\'accords de guitare');
  for (const c of tr.chops) assert.ok(SX.parseSeq(c).some((n) => n.beats <= 0.25), 'notes piquées à la double croche');
  assert.ok(tr.gateChops < 0.5);
  const beats = (sq) => SX.parseSeq(sq).reduce((a, n) => a + n.beats, 0);
  assert.strictEqual(beats(tr.bass), 16); assert.strictEqual(beats(tr.lead), 16);
  for (const c of tr.chops) assert.strictEqual(beats(c), 16);
});

test('rentrées : musique grave et inquiétante devant la porte (4 premières secondes), puis la piste de l\'année', () => {
  assert.strictEqual(SX.musicFor('rentree24', 1), 'gravite');
  assert.strictEqual(SX.musicFor('rentree25', 3.5), 'gravite');
  assert.strictEqual(SX.musicFor('rentree24', 5), 'rock');
  assert.strictEqual(SX.musicFor('rentree25', 5), 'electro');
  assert.strictEqual(SX.musicFor('janson', 1), 'ouverture');
  const tr = SX.tracks.gravite;
  assert.ok(tr.bpm <= 80 && tr.voices.some((v) => v.inst === 'orgue') && tr.voices.some((v) => v.inst === 'timbale'));
});
