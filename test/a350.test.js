// L'A350 de face : plan de 2 s après l'atterrissage, avion détaillé au sol qui avance vers la caméra, musique sereine.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
require('../tools/load.js')();
const noop = () => {};
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : String(k).startsWith('create') ? () => ({ addColorStop: noop }) : k === 'measureText' ? () => ({ width: 10 }) : noop), set: (o, k, v) => { o[k] = v; return true; } });
const api = { assets: {}, audio: { sfx: noop }, particles: { burst: noop }, fired: new Set(), still: true };
const sc = SX.scenes.find((s) => s.id === 'a350'), P = SX.P3;

test('A350 de face : 3,4 s, entre l\'atterrissage et Toulouse, piste sereine', () => {
  assert.strictEqual(sc.duration, 3.4);
  const ids = SX.scenes.map((s) => s.id), i = ids.indexOf('a350');
  assert.deepStrictEqual(ids.slice(i - 1, i + 2), ['blagnac', 'a350', 'toulouse']);
  assert.strictEqual(SX.musicFor('a350'), 'serenite');
  const tr = SX.tracks.serenite;
  assert.ok(tr.bpm <= 72 && tr.voices.length >= 4, 'lente, orchestrale');
  for (const v of tr.voices) assert.ok(SX.parseSeq(v.seq).length > 0);
  const semis = (f) => ((Math.round(12 * Math.log2(f / SX.noteFreq('G3'))) % 12) + 12) % 12, sol = new Set([0, 2, 4, 5, 7, 9, 11]);
  for (const v of tr.voices) for (const n of SX.parseSeq(v.seq)) if (n.f) assert.ok(sol.has(semis(n.f)), `${n.f.toFixed(1)} Hz hors de sol majeur`);
  const cordes = tr.voices.filter((v) => v.inst === 'strings').map((v) => SX.parseSeq(v.seq));
  assert.ok(cordes.some((s) => semis(s[0].f) === 5 && semis(s[1].f) === 4), 'quarte suspendue (do) résolue sur la tierce (si)');
});

test('A350 de face : au plus 4 000 faces, avion détaillé qui remplit le cadre', () => {
  for (let t = 0; t <= sc.duration; t += 0.1) {
    SX.facesDrawn = 0; sc.draw(ctx, t, api);
    assert.ok(SX.facesDrawn > 600 && SX.facesDrawn <= 4000, `${t.toFixed(1)} s : ${SX.facesDrawn} faces`);
  }
  const face = SX.M.a350({ face: true }).faces.length, std = SX.M.a350().faces.length;
  assert.ok(face > std + 150, `modèle de face plus détaillé (${face} contre ${std})`);
  // l'envergure occupe l'essentiel de la largeur, le nez est au-dessus de l'horizon
  const cam = SX.a350Camera(1), pose = SX.a350Pose(1), at = (p) => P.project(P.transform({ verts: [p], faces: [] }, pose).verts[0], cam);
  const g = at(SX.M.a350.feux.vert), d = at(SX.M.a350.feux.rouge);
  assert.ok(g[0] < SX.W * 0.2 && d[0] > SX.W * 0.8, 'ailes de bord à bord');
  assert.ok(d[0] > g[0], 'feu rouge (gauche de l\'avion) à droite de l\'écran, vu de face');
});

test('A350 de face : roues au sol, l\'avion avance vers la caméra', () => {
  const bas = (t) => Math.min(...P.transform(SX.M.a350({ face: true }), SX.a350Pose(t)).verts.map((v) => v[1]));
  for (const t of [0, 1, 2, 2.2, 3]) assert.ok(Math.abs(bas(t)) < 0.05, `roues à ${bas(t).toFixed(3)}`);
  const dist = (t) => SX.a350Camera(t).pos[2] - SX.a350Pose(t).t[2];
  assert.ok(dist(2) < dist(0), 'il se rapproche');
  const src = fs.readFileSync(path.join(__dirname, '../src/scenes/09c-a350.js'), 'utf8');
  assert.doesNotMatch(src, /airbus|air france|fillText|SX\.text\(/i);
});

test('A350 de face : les réacteurs hurlent une seule fois, au début du plan, puis decrescendo et sifflement qui descend', () => {
  const sfx = [], A = { assets: {}, audio: { sfx: (n, k) => sfx.push(n) }, particles: { burst: noop }, fired: new Set(), still: false };
  for (let t = 0; t < sc.duration; t += 1 / 30) sc.draw(ctx, t, A);
  assert.deepStrictEqual(sfx.filter((n) => n === 'reacteurs'), ['reacteurs']);
  const still = [], A2 = Object.assign({}, A, { audio: { sfx: (n) => still.push(n) }, fired: new Set(), still: true });
  sc.draw(ctx, 0.5, A2); assert.strictEqual(still.length, 0, 'image fixe : silence');
  // faux contexte audio : on relève les automatisations de gain et de fréquence
  const calls = [], param = (name) => { const p = { value: 1 }; for (const m of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'cancelScheduledValues']) p[m] = (v, t) => calls.push([name, m, v, t]); return p; };
  const node = (o) => Object.assign({ connect() {}, disconnect() {} }, o);
  const ac = { currentTime: 10, createGain: () => node({ gain: param('gain') }), createOscillator: () => node({ frequency: param('freq'), detune: param('detune'), start() {}, stop() {} }),
    createBiquadFilter: () => node({ frequency: param('filtre'), Q: param('Q') }), createBufferSource: () => node({ start() {}, stop() {} }) };
  const a = new SX.Audio(); a.ctx = ac; a.master = ac.createGain(); a.musicBus = ac.createGain(); a.musicBus.gain = param('music'); a.noise = {};
  a.sfx('reacteurs');
  const freqs = calls.filter((c) => c[0] === 'freq');
  assert.ok(freqs.some((c) => c[1] === 'setValueAtTime' && c[2] >= 2000 && c[2] <= 4000), 'sifflement aigu de 2 à 4 kHz');
  for (const c of freqs.filter((x) => x[1] === 'exponentialRampToValueAtTime')) assert.ok(c[2] < 2000 && c[3] > 11.5, 'la hauteur descend sur environ 2 s');
  const decr = calls.filter((c) => c[0] === 'gain' && c[1] === 'exponentialRampToValueAtTime');
  assert.ok(decr.length >= 3 && decr.every((c) => c[2] <= 0.001 && c[3] > 11.5), 'chaque couche s\'éteint vers 2 s');
  const music = calls.filter((c) => c[0] === 'music');
  assert.ok(music.some((c) => c[1] === 'setValueAtTime' && c[2] < 0.5) && music.some((c) => c[1] === 'linearRampToValueAtTime' && c[2] === 1), 'la musique remonte à mesure que le hurlement s\'éteint');
});

test('A350 de face : arrêt en douceur, tangage du nez, puis deux appels de phare et phares allumés à la fin', () => {
  const TS = SX.A350_ARRET, z = (t) => SX.a350Pose(t).t[2], v = (t) => (z(t + 0.01) - z(t)) / 0.01;
  assert.ok(TS + 1.2 <= sc.duration, 'le temps de voir l\'arrêt et les appels');
  assert.ok(v(1) > v(TS - 0.1) && v(TS - 0.02) < v(1) / 4 && v(TS + 0.3) === 0, 'décélération douce jusqu\'à l\'arrêt');
  assert.ok([0.1, 0.2, 0.3].some((d) => Math.abs(SX.a350Pose(TS + d).rx) > 0.004) && Math.abs(SX.a350Pose(sc.duration).rx) < 0.002, 'le nez plonge puis se stabilise');
  const pas = 0.01, etats = []; for (let t = 0; t <= sc.duration + 1e-9; t += pas) etats.push([t, SX.a350Phares(t)]);
  const ext = etats.filter(([, on], k) => k && !on && etats[k - 1][1]).map(([t]) => t);
  assert.strictEqual(ext.length, 2, 'deux extinctions');
  assert.ok(ext.every((t) => t >= TS), 'après l\'arrêt');
  for (const [a, b] of SX.A350_APPELS) assert.ok(b - a >= 0.1 && b - a <= 0.2, 'extinction franche, environ 0,15 s');
  assert.ok(SX.A350_APPELS[1][0] - SX.A350_APPELS[0][1] >= 0.15, 'rallumé environ 0,2 s entre les deux');
  assert.ok(SX.a350Phares(sc.duration - 0.01) && SX.a350Phares(0), 'allumés au début et à la fin');
  // les verres des trois phares s'éteignent vraiment dans le modèle
  const emis = (m) => m.faces.filter((f) => f.e && f.c === '#fff6c8').length;
  assert.ok(emis(SX.M.a350({ face: true })) - emis(SX.M.a350({ face: true, eteints: true })) >= 30);
});
