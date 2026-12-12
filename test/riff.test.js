// Riff du chat guitariste (résultats de véto) : composition French house, son synthétisé, gros plan de 7 s synchronisé.
const test = require('node:test');
const assert = require('node:assert');
require('../tools/load.js')();

const sc = () => SX.scenes.find((x) => x.id === 'veto');
const BPM = () => SX.vetoBpm();
// Canevas factice : note les couleurs remplies et toutes les coordonnées passées aux fonctions de tracé.
function fauxCanevas() {
  const fills = [], ops = [];
  const g = new Proxy({ fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, lineWidth: 1 }, {
    get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : k.startsWith('create') ? () => ({ addColorStop() {} })
      : (...a) => { if (k === 'fill' || k === 'fillRect') fills.push(o.fillStyle); ops.push(k + a.map((v) => (typeof v === 'number' ? v.toFixed(2) : '')).join(',')); }),
    set: (o, k, v) => { o[k] = v; return true; },
  });
  return { g, fills, ops };
}
const api = (sfx = []) => ({ audio: { sfx: (n, k) => sfx.push([n, k]) }, particles: { clear() {}, burst() {} }, fired: new Set(), still: false, assets: {} });

test('riff : composition originale en ré dorien, mesure répétée puis variée, notes étouffées et ouvertes, accord final tenu', () => {
  const R = SX.RIFF_DAFT, seq = SX.parseSeq(R.guitar), beats = (s) => SX.parseSeq(s).reduce((a, n) => a + n.beats, 0);
  assert.strictEqual(R.beats, 16);
  assert.strictEqual(beats(R.guitar), 16); assert.strictEqual(beats(R.bass), 16);
  assert.strictEqual(R.drums.length, 32, 'une lettre par croche');
  assert.strictEqual(R.mute.length, seq.length, 'un signe d\'attaque par note ou silence');
  for (let i = 0; i < seq.length; i++) assert.strictEqual(seq[i].f === 0, R.mute[i] === '.', `note ${i}`);
  const dorien = new Set([0, 2, 3, 5, 7, 9, 10]); // ré dorien : ré mi fa sol la si do
  for (const n of seq.filter((x) => x.f)) assert.ok(dorien.has(((Math.round(12 * Math.log2(n.f / SX.noteFreq('D3'))) % 12) + 12) % 12), `${n.f.toFixed(1)} Hz hors du mode`);
  const tok = R.guitar.split(/\s+/);
  assert.deepStrictEqual(tok.slice(16, 24), tok.slice(0, 8), 'motif répété');
  assert.deepStrictEqual(tok.slice(32, 40), tok.slice(0, 8), 'motif répété');
  assert.deepStrictEqual(tok.slice(48, 55), tok.slice(0, 7), 'motif répété, levée vers l\'accord final');
  assert.notDeepStrictEqual(tok.slice(16, 32), tok.slice(0, 16), 'deuxième mesure variée');
  assert.ok(R.mute.includes('x') && R.mute.includes('o'), 'notes étouffées et ouvertes');
  assert.ok(seq[seq.length - 1].beats >= 2 && seq[seq.length - 1].f, 'accord final tenu');
  assert.ok(seq.filter((x) => x.f).every((n) => n.beats === 0.25 || n === seq[seq.length - 1]), 'doubles croches funky');
  // aucune reprise d'une autre piste du film
  for (const tr of Object.values(SX.tracks)) for (const s of [tr.lead, tr.bass, ...(tr.voices || []).map((v) => v.seq)]) if (s) assert.ok(!s.includes(tok.slice(0, 8).join(' ')));
});

test('riff : 6,6 s au tempo de la piste électro, grosse caisse à chaque temps, claps sur 2 et 4, charleston à contretemps', () => {
  const bpm = BPM(), tr = SX.tracks.electro, at = SX.sceneStart(SX.scenes, 'veto') + SX.VETO_RIFF - SX.sceneStart(SX.scenes, 'matrice');
  assert.ok(Math.abs(bpm - SX.bpmAt(tr, at, tr.span)) < 0.06, `tempo ${bpm}`);
  const b = 60 / bpm, ev = SX.daftRiffEvents(bpm), dur = SX.daftRiffDuree(bpm);
  assert.ok(dur >= 6.2 && dur <= 7, `durée ${dur.toFixed(2)} s`);
  for (const e of ev) assert.ok(e.t >= 0 && e.t + e.dur <= 7.3, `${e.kind} à ${e.t.toFixed(2)} s`);
  const at2 = (k) => ev.filter((e) => e.kind === k).map((e) => +(e.t / b).toFixed(3));
  assert.deepStrictEqual(at2('kick'), [...Array(16).keys()], 'grosse caisse à chaque temps');
  assert.deepStrictEqual(at2('clap'), [1, 3, 5, 7, 9, 11, 13, 15]);
  assert.ok(at2('hat').every((x) => x % 1 === 0.5) && at2('hat').length === 16);
  assert.deepStrictEqual(at2('crash'), [SX.RIFF_DAFT.final]);
  const g = ev.filter((e) => e.kind === 'guitar');
  assert.ok(g.every((e) => Math.abs(e.t / b * 4 - Math.round(e.t / b * 4)) < 1e-6), 'guitare sur la grille des doubles croches');
  assert.ok(g.filter((e) => e.mute).every((e) => e.dur < 0.25 * b), 'palm mute : notes brèves');
  assert.ok(ev.some((e) => e.kind === 'bass' && Math.abs(e.t / b % 1 - 0.5) < 1e-6), 'basse à contretemps');
});

test('riff : guitare saturée filtrée qui pompe ; la musique du plan baisse puis revient en fondu', () => {
  const calls = [], param = (name) => {
    const p = { value: 1 };
    for (const m of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'cancelScheduledValues', 'setTargetAtTime']) p[m] = (v, t) => { calls.push([name, m, v, t]); };
    return p;
  };
  const starts = [], node = (o) => Object.assign({ connect() {}, disconnect() {} }, o);
  const ctx = {
    currentTime: 10, sampleRate: 1000,
    createGain: () => node({ gain: param('gain') }),
    createOscillator: () => node({ frequency: param('freq'), detune: param('detune'), start: (t) => starts.push(t), stop() {} }),
    createBiquadFilter: () => node({ frequency: param('filtre'), Q: param('Q') }),
    createWaveShaper: () => node({ shaperOk: true }),
    createBufferSource: () => node({ start: (t) => starts.push(t), stop() {} }),
  };
  const a = new SX.Audio();
  a.ctx = ctx; a.master = ctx.createGain(); a.musicBus = ctx.createGain(); a.musicBus.gain = param('music'); a.noise = {};
  let shaper = null; const cw = ctx.createWaveShaper; ctx.createWaveShaper = () => (shaper = cw());
  const bpm = BPM(); a.sfx('daftriff', bpm);
  assert.ok(shaper && shaper.curve && shaper.curve.length >= 1024, 'distorsion par waveshaper');
  assert.ok(Math.abs(shaper.curve[shaper.curve.length - 1] - 1) < 1e-6 && shaper.curve[0] < -0.99);
  assert.ok(starts.length > 100 && Math.min(...starts) >= 10 && Math.max(...starts) <= 10 + 7, 'toutes les notes dans les 7 s');
  const filtre = calls.filter((c) => c[0] === 'filtre' && c[1] === 'exponentialRampToValueAtTime');
  assert.ok(filtre.length >= 10, 'filtre balayé à chaque temps');
  const music = calls.filter((c) => c[0] === 'music'), end = 10.005 + SX.daftRiffDuree(bpm);
  assert.ok(music.some((c) => c[1] === 'linearRampToValueAtTime' && c[2] <= 0.15 && c[3] < 10.2), 'la musique baisse sous le riff');
  const last = music[music.length - 1];
  assert.ok(last[1] === 'linearRampToValueAtTime' && last[2] === 1 && last[3] > end && last[3] < end + 1, 'puis revient en fondu');
  assert.ok(calls.filter((c) => c[0] === 'gain' && c[2] < 0.1).length >= 12, 'la guitare pompe sur la grosse caisse');
});

test('véto : gros plan de 7 s ; le riff part une seule fois, au début du gros plan, au tempo de la piste', () => {
  const S = sc(), GP = SX.VETO_RIFF, sfx = [], A = api(sfx), { g } = fauxCanevas();
  assert.ok(S.duration >= GP + 7);
  assert.ok(!SX.vetoGrosPlan(GP - 0.01) && SX.vetoGrosPlan(GP) && SX.vetoGrosPlan(GP + 6.99) && !SX.vetoGrosPlan(GP + 7));
  for (let t = 0; t < S.duration; t += 1 / 30) S.draw(g, t, A);
  const riffs = sfx.filter(([n]) => n === 'daftriff');
  assert.strictEqual(riffs.length, 1);
  assert.strictEqual(riffs[0][1], BPM());
  const sfx2 = [], A2 = api(sfx2);
  S.draw(g, GP - 0.02, A2); assert.ok(!sfx2.some(([n]) => n === 'daftriff'), 'pas avant le gros plan');
  S.draw(g, GP, A2); assert.ok(sfx2.some(([n]) => n === 'daftriff'));
  const still = []; const A3 = api(still); A3.still = true; S.draw(g, GP + 1, A3); assert.strictEqual(still.length, 0, 'image fixe : silence');
});

test('gros plan : synchronisé sur les temps (coup de tête, grosse caisse) et sur les notes jouées', () => {
  const bpm = BPM(), b = 60 / bpm;
  for (let k = 0; k < 16; k++) {
    const R = SX.riffTemps(k * b + 1e-9, bpm);
    assert.ok(R.bang > 0.99 && R.kick > 0.99, `temps ${k}`);
    assert.ok(SX.riffTemps((k + 0.5) * b, bpm).bang < 0.01, 'tête relevée entre les temps');
  }
  for (const e of SX.daftRiffEvents(bpm).filter((x) => x.kind === 'guitar')) assert.deepStrictEqual(SX.riffNote(e.t + 1e-6, bpm).e, e);
  assert.ok(!SX.riffTemps(13.5 * b, bpm).final && SX.riffTemps(14.2 * b, bpm).final);
});

test('gros plan : dessin animé à chaque image, chat rockeur, guitare, danseurs, stroboscope', () => {
  const bpm = BPM(), draw = (u) => { const c = fauxCanevas(); SX.rockeurRiff(c.g, u, bpm, []); return c; };
  for (let u = 0.1; u < 7; u += 1 / 30) assert.notStrictEqual(draw(u).ops.join(';'), draw(u + 1 / 30).ops.join(';'), `image figée à ${u.toFixed(2)} s`);
  const { fills, ops } = draw(1.3);
  for (const c of ['#c41e2c', '#ff4a4a', '#0a0a0e', SX.PELAGES.bebe.c, SX.PELAGES.bridget.c, '#c9a16b', '#ffd34e']) assert.ok(fills.includes(c), c);
  assert.ok(ops.filter((o) => o.startsWith('quadraticCurveTo')).length >= 6, 'cordes');
  assert.ok(ops.length > 600, `${ops.length} tracés : dessin fin`);
  const flash = (u) => { const f = draw(u).fills; return Number(/,([\d.]+)\)$/.exec(f[f.length - 1])[1]); };
  assert.ok(flash(2 * 60 / bpm + 0.005) > flash(2.5 * 60 / bpm) + 0.1, 'stroboscope sur le temps');
  assert.ok(SX.riffDanseurs().length >= 5 && SX.riffDanseurs().some((d) => d.kind === 'chien'));
});

test('gros plan : Bébé-chat puis Nash parlent dans des bulles, sans les bulles de la salle par-dessous', () => {
  const vraie = SX.bulle, vu = [];
  SX.bulle = (g, s, ...r) => { vu.push(s); return vraie(g, s, ...r); };
  try {
    const { g } = fauxCanevas(), A = api(); A.still = true;
    for (const [t, s] of [[5, SX.copy.elleLaFait], [7, SX.copy.ouaf]]) {
      vu.length = 0; sc().draw(g, t, A);
      assert.ok(SX.vetoGrosPlan(t));
      assert.deepStrictEqual(vu, [s]);
    }
  } finally { SX.bulle = vraie; }
});

test('agro : le gros plan du chat rockeur (DaftCat) reste inchangé', () => {
  const { g, fills } = fauxCanevas();
  SX.rockeurGrosPlan(g, 1, SX.copy.daftCat);
  assert.ok(fills.includes('#e0323c') && fills.includes('#0c0c10'));
});
