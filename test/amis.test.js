// Photo de famille de l'ENVT (src/scenes/11-envt.js) : les amis de la promo autour de Sixtine, leur dialogue en bulles.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
globalThis.SX = globalThis.SX || {};
require('../tools/load.js')();
const P = SX.P3, M = SX.M;

const noop = () => {};
const grad = { addColorStop: noop };
const recorder = () => {
  const log = [];
  const g = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : String(k).startsWith('create') ? () => grad : (...a) => log.push([k, ...a.map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))])),
    set: (o, k, v) => { if (k === 'fillStyle') log.push(['fillStyle', v]); o[k] = v; return true; },
  });
  return { g, log };
};
const img = { width: 56, height: 60, naturalWidth: 112, naturalHeight: 120 };
const api = (o = {}) => ({ assets: new Proxy({}, { get: () => img }), audio: { sfx: noop }, particles: { burst: noop, clear: noop }, fired: new Set(), still: true, ...o });
const envt = SX.scenes.find((s) => s.id === 'envt');
const F0 = SX.ENVT_FAMILLE, FIN = envt.duration - F0; // la photo, en temps local
const cam = () => SX.envtFamilleCamera;
const bbox = (m) => {
  const q = m.verts.map((v) => P.project(v, cam())).filter(Boolean);
  return { x0: Math.min(...q.map((p) => p[0])), x1: Math.max(...q.map((p) => p[0])), y0: Math.min(...q.map((p) => p[1])), y1: Math.max(...q.map((p) => p[1])) };
};
const inter = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const S = SX.ENVT_SIXTINE, six = (() => { // Sixtine, sautillement compris
  const m = M.sixtine({ outfit: 'sweat', conf: 1 }), a = bbox(P.transform(m, { t: S })), b = bbox(P.transform(m, { t: [S[0], 0.2, S[2]] }));
  return { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) };
})();

test('amis : au moins 28 amis, placés et dans le cadre à la fin de la photo', () => {
  const F = SX.envtAmis(FIN);
  assert.ok(F.length >= 28, `${F.length} amis`);
  const vus = F.filter((a) => { if (!a.placed) return false; const b = bbox(SX.envtAmiMesh(a, FIN)); return b.x0 > 0 && b.x1 < SX.W && b.y0 > 0 && b.y1 < SX.H; });
  assert.ok(vus.length >= 28, `${vus.length} amis visibles`);
  assert.ok(six.x0 < SX.W / 2 && six.x1 > SX.W / 2, 'Sixtine au centre de la photo');
});

test('amis : trois rangs (accroupis, debout, sur le muret), tenues et gestes variés, personnages génériques', () => {
  const F = SX.envtAmis(FIN);
  assert.strictEqual(new Set(F.map((a) => a.row)).size, 3);
  assert.ok(F.some((a) => a.crouch) && F.some((a) => a.y > 0.3), 'accroupis devant, debout sur le muret au fond');
  for (const k of ['blouse', 'sweat', 'echarpe', 'libre']) assert.ok(F.some((a) => a.tenue === k), k);
  for (const k of ['haut', 'pouce', 'v', 'epauleD', 'epauleG', 'saute', 'applaudit']) assert.ok(F.some((a) => a.pose === k), k);
  const sauteur = F.find((a) => a.pose === 'saute');
  const hauteurs = [0, 0.1, 0.2, 0.3].map((d) => SX.envtAmis(FIN - 1 + d).find((a) => a.seed === sauteur.seed).p[1]);
  assert.ok(Math.max(...hauteurs) > 0.2, 'un ami saute');
  // personnages génériques dessinés en 3D (aucune photo), visages et coiffures variés
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'scenes', '11-envt.js'), 'utf8');
  assert.doesNotMatch(src.slice(src.indexOf('SX.envtAmiMesh'), src.indexOf('function famille')), /SX\.photo|assets/);
  const formes = new Set(F.map((a) => SX.envtAmiMesh(a, FIN).faces.length));
  assert.ok(formes.size >= 8, 'silhouettes variées');
});

test('amis : ils arrivent des côtés, en courant, puis se placent', () => {
  const debut = SX.envtAmis(0), placeX = (a) => a.x;
  const dehors = debut.filter((a) => !a.placed);
  assert.ok(dehors.length >= debut.length - 2, 'presque tous arrivent pendant la photo');
  for (const a of dehors) assert.ok(Math.abs(a.p[0] - placeX(a)) > 4 && a.walk !== undefined, `ami ${a.seed} hors de sa place, en course`);
  assert.ok(SX.envtAmis(1.2).some((a) => !a.placed && Math.abs(a.ry) > 1), 'de profil pendant la course');
  assert.ok(SX.envtAmis(3).every((a) => a.placed && Math.abs(a.p[0] - a.x) < 1e-9 && a.ry === 0), 'tous en place, face à l\'objectif');
});

test('amis : Sixtine et les animaux jamais masqués', () => {
  for (let l = 0; l <= FIN; l += 0.1) {
    const A = SX.envtAnimaux(l), minZ = Math.min(...A.map((a) => a.p[2]));
    for (const a of SX.envtAmis(l)) {
      assert.ok(a.z < S[2], 'tous les amis derrière Sixtine (dessinés avant elle)');
      assert.ok(a.z <= minZ, 'derrière les animaux (dessinés avant eux)');
    }
  }
  const kinds = new Set(SX.envtAnimaux(FIN).map((a) => a.k));
  for (const k of ['vache', 'mouton', 'chien', 'serpent', 'hibou', 'nash', 'bridget', 'bebe']) assert.ok(kinds.has(k), k);
  assert.ok(six.y1 < SX.H && six.y0 > 0, 'Sixtine entière dans le cadre');
  // ordre des calques : amis, puis Sixtine, puis les animaux
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'scenes', '11-envt.js'), 'utf8');
  assert.match(src, /rang\(2\), rang\(1\), rang\(0\), \[six\], A\.filter/);
});

test('amis : budget de faces de la photo (pas de 0,1 s) et coût d\'un ami', () => {
  let max = 0;
  for (let t = F0; t <= envt.duration; t += 0.1) { SX.facesDrawn = 0; envt.draw(recorder().g, t, api()); max = Math.max(max, SX.facesDrawn); }
  assert.ok(max <= 4000, `${max} faces`);
  const a = SX.envtAmis(FIN)[10];
  assert.ok(SX.envtAmiMesh(a, FIN).faces.length <= 160, `un ami : ${SX.envtAmiMesh(a, FIN).faces.length} faces`);
});

test('amis : dialogue en bulles avant « Bravo Sixtine ! », assez long pour être lu, sans masquer Sixtine', () => {
  const D = SX.ENVT_DIALOGUE;
  assert.deepStrictEqual(D.map((d) => d.k), ['amisReves', 'amisOui', 'amisIntelligence', 'amisTravail']);
  assert.strictEqual(SX.copy.amisOui, 'Oui !');
  for (let i = 0; i < D.length; i++) {
    assert.ok(D[i].a - D[i].de >= SX.lecture(SX.copy[D[i].k]), `${D[i].k} : ${D[i].a - D[i].de} s`);
    if (i) assert.ok(D[i].de >= D[i - 1].a, 'l\'un après l\'autre');
  }
  assert.ok(F0 + D[D.length - 1].a <= SX.ENVT_BRAVO, 'avant le bandeau');
  assert.ok(D[1].qui.length >= 4, 'tous répondent');
  for (const s of ['amisReves', 'amisIntelligence', 'amisTravail']) for (const l of SX.bulleLignes(SX.copy[s], 120)) assert.ok(SX.textWidth(l) <= 120, l);
  const vraie = SX.bulle, cadres = {};
  SX.bulle = (g, s, ...r) => { const b = vraie(g, s, ...r); (cadres[s] = cadres[s] || []).push(b); return b; };
  try {
    for (let t = F0; t < envt.duration; t += 0.05) {
      const avant = Object.values(cadres).flat().length;
      envt.draw(recorder().g, t, api());
      const ici = Object.values(cadres).flat().slice(avant).map(([x, y, w, h]) => ({ x0: x, x1: x + w, y0: y, y1: y + h }));
      for (const b of ici) { assert.ok(!inter(b, six), `bulle sur Sixtine à ${t.toFixed(2)} s`); assert.ok(b.y0 >= 16, 'sous le titre'); }
      ici.forEach((b, i) => ici.slice(i + 1).forEach((c) => assert.ok(!inter(b, c), `bulles qui se chevauchent à ${t.toFixed(2)} s`)));
      if (t >= SX.ENVT_BRAVO) assert.strictEqual(ici.length, 0, 'plus de bulle sous le bandeau');
    }
  } finally { SX.bulle = vraie; }
  for (const k of ['amisReves', 'amisOui', 'amisIntelligence', 'amisTravail']) assert.ok(cadres[SX.copy[k]], `${k} en bulle`);
});

test('amis : cris de joie et applaudissements synthétisés au « Oui ! » et après « Bravo »', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'audio.js'), 'utf8');
  assert.match(src, /case 'bravos':/);
  const sons = [], a = api({ still: false, audio: { sfx: (n) => sons.push(n) } });
  for (let t = F0; t < envt.duration; t += 0.05) envt.draw(recorder().g, t, a);
  assert.strictEqual(sons.filter((n) => n === 'bravos').length, 2);
});

test('amis : durée du film dans les bornes (178 à 225 s)', () => {
  const total = SX.timeline(SX.scenes).total;
  assert.ok(total >= 178 && total <= 225, `${total} s`);
  assert.ok(SX.ENVT_BRAVO < envt.duration - 3, 'trois secondes de « Bravo » au moins');
});

test('aucune scène avec état : même image pour le même instant', () => {
  for (const sc of SX.scenes) for (const k of [0.3, 0.7]) {
    const t = sc.duration * k, a = recorder(), b = recorder();
    sc.draw(a.g, t, api()); sc.draw(b.g, t, api());
    assert.deepStrictEqual(a.log, b.log, `${sc.id} à ${t.toFixed(2)} s`);
  }
  for (const l of [0.5, 2, 6, 10]) { const a = recorder(), b = recorder(); envt.draw(a.g, F0 + l, api()); envt.draw(b.g, F0 + l, api()); assert.deepStrictEqual(a.log, b.log); }
});
