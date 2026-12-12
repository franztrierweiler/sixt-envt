// Coupé de la rue de la Pompe : sens de marche, voie de droite, orientation, roues, aucun texte ni logo, budget de faces.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
require('../tools/load.js')();
const P = SX.P3, M = SX.M;
const noop = () => {};
const proxy = (log) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : String(k).startsWith('create') ? () => ({ addColorStop: noop }) : k === 'measureText' ? () => ({ width: 10 }) : (...a) => log && log(k, a)), set: (o, k, v) => { o[k] = v; return true; } });
const janson = SX.scenes.find((s) => s.id === 'janson');
const T0 = 10.1; // instant de passage devant la bouche de métro, à vitesse constante (sans arrêt)
const A = SX.JANSON_ARRET; // arrêt du coupé devant la façade dans la scène janson

test('coupé : il roule de +x vers −x, à vitesse constante', () => {
  const a = SX.jansonVoiture(T0 - 1, T0), b = SX.jansonVoiture(T0, T0), c = SX.jansonVoiture(T0 + 1, T0);
  assert.ok(b.pos[0] < a.pos[0] && c.pos[0] < b.pos[0], 'vers −x');
  assert.ok(Math.abs((a.pos[0] - b.pos[0]) - (b.pos[0] - c.pos[0])) < 1e-9);
  assert.deepStrictEqual(b.dir, [-1, 0, 0]);
  assert.strictEqual(b.pos[0], -12, 't0 : devant la bouche de métro');
});

test('coupé : circulation à droite, sur la voie côté lycée', () => {
  const v = SX.jansonVoiture(T0, T0), d = v.dir;
  const droite = [d[1] * 0 - d[2] * 1, d[2] * 0 - d[0] * 0, d[0] * 1 - d[1] * 0]; // d × y
  assert.ok(droite[2] < 0, 'sa droite est −z, du côté du lycée');
  const bordure = 6.15, axe = (6.15 + 18) / 2, demi = 0.97; // chaussée de z = 6,15 à 18 ; demi-largeur aux hanches
  assert.ok(v.pos[2] - demi > bordure && v.pos[2] + demi < axe, `voie de droite : z = ${v.pos[2]}`);
  SX.jansonPassants(0).filter((p) => p.dir[2] === 0).forEach((p) => assert.ok(p.pos[2] < bordure, 'les passants restent sur le trottoir'));
});

test('coupé : le nez et les roues avant sont dans le sens de la marche', () => {
  const v = SX.jansonVoiture(T0, T0), w = P.transform({ verts: [[0, 0.5, 2.28], [0, 0.5, -2.28], [0.78, 0.33, 1.22], [0.785, 0.35, -1.23]], faces: [] }, { ry: v.ry, t: v.pos });
  const [nez, poupe, av, ar] = w.verts;
  assert.ok((nez[0] - poupe[0]) * v.dir[0] > 4.4, 'nez devant');
  assert.ok((av[0] - ar[0]) * v.dir[0] > 2.4, 'roues avant devant');
  assert.ok(Math.abs(nez[2] - poupe[2]) < 1e-9, 'aligné sur la rue');
});

test('coupé : les roues tournent avec la distance parcourue, sans glisser', () => {
  const a = SX.jansonVoiture(T0, T0), b = SX.jansonVoiture(T0 + 0.5, T0);
  const d = Math.abs(b.pos[0] - a.pos[0]);
  assert.ok(Math.abs((b.wheel - a.wheel) * 0.34 - d) < 1e-9, 'angle × rayon = distance');
  assert.ok(b.wheel > a.wheel, 'roulement vers l\'avant (rotation rx positive : le haut de la roue avance)');
  const m0 = M.coupe({ wheel: 0 }), m1 = M.coupe({ wheel: 1 });
  const moved = m0.verts.filter((p, i) => Math.hypot(p[0] - m1.verts[i][0], p[1] - m1.verts[i][1], p[2] - m1.verts[i][2]) > 1e-6);
  assert.ok(moved.length >= 40, `branches des jantes : ${moved.length} sommets`);
  assert.ok(moved.every((p) => Math.abs(Math.abs(p[2]) - 1.225) < 0.3 && p[1] < 0.6), 'seules les roues bougent');
});

test('coupé : silhouette détaillée (vitres ouvertes sur l\'habitacle, phares ronds, bandeau arrière, étriers), version lointaine plus légère', () => {
  const m = M.coupe(), l = M.coupe({ lod: 1 });
  assert.strictEqual(m.marks.vitres.length, 6, 'deux vitres et deux custodes, pare-brise, lunette');
  assert.strictEqual(m.marks.phares.length, 2);
  assert.ok(m.faces.some((f) => f.e && f.c === '#d0242a'), 'bandeau arrière');
  assert.ok(m.faces.filter((f) => f.c === '#d6a422').length >= 24, 'étriers de frein');
  assert.ok(m.faces.some((f) => f.c === '#5a3524'), 'sièges');
  assert.ok(l.faces.length < m.faces.length * 0.75, `${l.faces.length} faces au loin contre ${m.faces.length}`);
  assert.ok(M.coupe({ lights: true }).faces.filter((f) => f.e && f.c === '#fff2cf').length === 2, 'phares allumés');
});

test('coupé : ni texte, ni logo, ni écusson', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'models.js'), 'utf8');
  const bloc = src.slice(src.indexOf('const COUPE = {'), src.indexOf('coupe.vernis'));
  assert.doesNotMatch(bloc, /porsche|\b911\b|SX\.text|fillText/i);
  const calls = [];
  const v = SX.jansonVoiture(T0, T0), m = M.coupe({ wheel: v.wheel, lights: true }), w = P.transform(m, { ry: v.ry, t: v.pos });
  w.marks = m.marks;
  M.coupe.vernis(proxy((k) => calls.push(k)), w, SX.jansonCamera(T0, true), { lights: true });
  assert.ok(calls.length > 0 && !calls.some((k) => /text|drawImage/i.test(k)), 'le vernis ne dessine que des formes');
  // capot et poupe : aucune petite face au milieu (écusson) autre que la carrosserie, le noir et les feux
  const C = '#b8262b';
  for (const f of m.faces) {
    const c = [0, 1, 2].map((k) => f.i.reduce((s, i) => s + m.verts[i][k], 0) / f.i.length);
    if (Math.abs(c[0]) < 0.25 && Math.abs(c[2]) > 1.6 && c[1] > 0.4 && c[1] < 1.1) assert.ok([C, '#16171a', '#26282c', '#d0242a'].includes(f.c), `face ${f.c} en ${c.map((x) => x.toFixed(2))}`);
  }
});

test('coupé (janson) : freinage doux, arrêt devant la façade, redémarrage doux, sortie avant la fin du plan', () => {
  const V = (t) => SX.jansonVoiture(t, 0, A);
  let prev = V(0);
  for (let t = 0.01; t <= janson.duration; t += 0.01) {
    const v = V(t);
    assert.ok(v.pos[0] <= prev.pos[0] + 1e-9, `jamais en arrière (${t.toFixed(2)} s)`);
    assert.ok(Math.abs(prev.pos[0] - v.pos[0]) < 8.3 * 0.01 + 1e-6, 'position continue');
    assert.ok(Math.abs(v.v - prev.v) / 0.01 < 4.5, `décélération et accélération douces (${t.toFixed(2)} s)`);
    prev = v;
  }
  for (let t = A.t1; t < A.t2; t += 0.1) { const v = V(t); assert.strictEqual(v.pos[0], A.x); assert.strictEqual(v.v, 0); assert.ok(v.frein, 'feux stop pendant l\'arrêt'); }
  assert.ok(A.x > -10 && A.x < 26, 'devant la façade du lycée');
  assert.ok(A.t2 - A.t1 >= 2, 'un moment');
  assert.ok(V(A.t1 - A.tb / 2).frein && !V(A.t2 + 1).frein && !V(A.t1 - A.tb - 0.1).frein, 'feux stop au freinage seulement');
  assert.ok(M.coupe().faces.length > 0 && SX.jansonVoiture(A.t1, 0, A).wheel === SX.jansonVoiture(A.t2, 0, A).wheel, 'roues immobiles à l\'arrêt');
  // bien cadré pendant l'arrêt : entièrement dans l'image
  for (let t = A.t1; t <= A.t2; t += 0.2) {
    const cam = SX.jansonCamera(t, true);
    for (const dx of [-2.3, 2.3]) for (const dz of [-0.95, 0.95]) for (const y of [0, 1.25]) {
      const p = P.project([A.x + dx, y, 7.5 + dz], cam);
      assert.ok(p && p[0] > 0 && p[0] < SX.W && p[1] > 0 && p[1] < SX.H, `coin du coupé hors champ à ${t.toFixed(1)} s`);
    }
  }
  // sorti du champ avant la fin du plan, et loin de la caméra quand elle descend vers la porte
  const fin = V(janson.duration - 1.5), cam = SX.jansonCamera(janson.duration - 1.5, true);
  const p = P.project([fin.pos[0] + 2.3, 1.2, 7.5], cam);
  assert.ok(!p || p[0] < 0 || p[1] > SX.H, 'hors champ');
  for (let t = 0; t <= janson.duration; t += 0.1) { const c = SX.jansonCamera(t, true).pos, v = V(t).pos; assert.ok(Math.hypot(c[0] - v[0], c[2] - v[2]) > 3, `caméra dans le coupé à ${t.toFixed(1)} s`); }
});

test('coupé (janson) : ni Sixtine ni les passants ne le traversent', () => {
  for (let t = 0; t <= janson.duration; t += 0.05) {
    const v = SX.jansonVoiture(t, 0, A).pos, dans = (x, z) => Math.abs(x - v[0]) < 2.6 && Math.abs(z - v[2]) < 1.3;
    const s = SX.jansonPose(t, true);
    assert.ok(!dans(s.x, s.z), `Sixtine à ${t.toFixed(2)} s`);
    for (const p of SX.jansonPassants(t)) assert.ok(!dans(p.pos[0], p.pos[2]), `passant ${p.seed} à ${t.toFixed(2)} s`);
  }
});

test('coupé : bruitage quand il repart et passe à la hauteur de la caméra', () => {
  const sfx = [], api = { assets: {}, audio: { sfx: (n) => sfx.push([n, t]) }, particles: { burst: noop, clear: noop }, fired: new Set(), still: false };
  let t = 0;
  for (; t <= janson.duration; t += 0.05) janson.draw(proxy(), t, api);
  const w = sfx.filter(([n]) => n === 'whoosh');
  assert.strictEqual(w.length, 1);
  const at = w[0][1], cam = SX.jansonCamera(at, true), x = SX.jansonVoiture(at, 0, A).pos[0];
  assert.ok(at > A.t2, 'après le redémarrage');
  assert.ok(Math.abs(x - cam.pos[0]) < 6, `voiture en x = ${x.toFixed(1)}, caméra en ${cam.pos[0].toFixed(1)}`);
});

test('coupé : au plus 4 000 faces par image pendant son passage (janson, rentrées)', () => {
  const api = { assets: {}, audio: { sfx: noop }, particles: { burst: noop, clear: noop }, fired: new Set(), still: true };
  const g = proxy();
  for (const [id, a, b] of [['janson', A.t1 - A.tb, A.t2 + A.ta], ['rentree24', 0, 3], ['rentree25', 0, 3]]) {
    const sc = SX.scenes.find((s) => s.id === id);
    for (let t = a; t <= b; t += 0.1) {
      SX.facesDrawn = 0; sc.draw(g, t, api);
      assert.ok(SX.facesDrawn <= 4000, `${id} à ${t.toFixed(1)} s : ${SX.facesDrawn} faces`);
    }
  }
});
