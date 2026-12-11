// Campus de l'ENVT en 3D (src/scenes/envt-decor.js) : contenu, budget de faces, caméra du drone, ombres et lumière.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
globalThis.SX = globalThis.SX || {};
require('../tools/load.js')();
const P = SX.P3;

const noop = () => {};
const grad = { addColorStop: noop };
const recorder = () => {
  const log = [];
  const g = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : String(k).startsWith('create') ? () => grad : (...a) => log.push([k, ...a.map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))])),
    set: (o, k, v) => { if (k === 'fillStyle') log.push(['fillStyle', v]); o[k] = v; return true; },
  });
  return { g, log };
};
const img = { width: 56, height: 60, naturalWidth: 112, naturalHeight: 120 };
const api = () => ({ assets: new Proxy({}, { get: () => img }), audio: { sfx: noop }, particles: { burst: noop }, fired: new Set(), still: true });
const envt = SX.scenes.find((s) => s.id === 'envt');
const muet = new Proxy({}, { get: (o, k) => (k in o ? o[k] : String(k).startsWith('create') ? () => grad : noop), set: (o, k, v) => { o[k] = v; return true; } });
const ACCUEIL = P.camera([1.2, 1.3, 33.2], [-0.6, 0.9, 27], 54);

test('envt-decor.js est chargé juste avant 11-envt.js', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /<script src="src\/scenes\/envt-decor\.js"><\/script>\s*<script src="src\/scenes\/11-envt\.js"><\/script>/);
  assert.strictEqual(typeof SX.envtDecor, 'function');
});

test('ENVT : au plus 4 000 faces par image en drone et à l\'accueil ; le décor laisse la place aux personnages', () => {
  const max = {};
  for (let t = 1.5; t < 10; t += 0.05) {
    SX.facesDrawn = 0;
    envt.draw(muet, t, api());
    const ph = SX.envtPhase(t);
    max[ph] = Math.max(max[ph] || 0, SX.facesDrawn);
  }
  assert.ok(max.drone <= 3600 && max.drone > 1500, `drone : ${max.drone} faces`);
  assert.ok(max.accueil <= 4000, `accueil : ${max.accueil} faces`);
  SX.facesDrawn = 0; SX.envtDecor(recorder().g, ACCUEIL, 7);
  assert.ok(SX.facesDrawn <= 2000 && SX.facesDrawn > 800, `décor seul à l'accueil : ${SX.facesDrawn} faces`);
});

test('ENVT : bâtiment principal en barre, entrée marquée (auvent, perron, « ENVT »), ailes, cliniques, élevage', () => {
  const U = SX.envtUnits(), PL = SX.ENVT_PLAN;
  const bb = (u) => { const v = u.layers[0][0].verts; return [0, 1, 2].map((k) => [Math.min(...v.map((p) => p[k])), Math.max(...v.map((p) => p[k]))]); };
  const bats = U.filter((u) => !u.props && u.layers.length >= 2).map(bb);
  const longue = bats.filter(([x, y, z]) => x[1] - x[0] >= 25 && y[1] > 9 && z[1] - z[0] <= 12);
  assert.ok(longue.length >= 2, 'longues barres de trois niveaux');
  assert.ok(bats.length >= 12, `${bats.length} bâtiments`);
  const cols = new Set(SX.envtCampus().faces.map((f) => f.c));
  for (const c of ['#b1543d', '#a8452e', '#f2efe6', '#4a3a2c', '#efebe2']) assert.ok(cols.has(c), c); // brique, tuiles, béton clair, lettres, cliniques blanches
  const e = U.find((u) => u.layers.length === 3); // l'avant-corps : corps, détails, lettres
  assert.ok(e && e.layers[2][0].faces.length >= 8 && e.layers[2][0].faces.length <= 14, 'quatre lettres sobres');
  const lt = e.layers[2][0], pts = lt.faces.flatMap((f) => f.i.map((k) => lt.verts[k]));
  assert.ok(pts.every((v) => Math.abs(v[0]) < 3 && v[1] > PL.entree.H - 2), 'lettres centrées sur l\'attique');
});

test('ENVT : allées, parking à vélos, massifs, mobilier, pins et platanes, pré clôturé et animaux', () => {
  const U = SX.envtUnits(), props = U.flatMap((u) => u.props || []), PL = SX.ENVT_PLAN;
  const arbres = props.filter((p) => p.mesh && p.mesh.near);
  assert.ok(arbres.length >= 40, `${arbres.length} grands arbres`);
  assert.ok(arbres.every((p) => p.mesh.far.faces.length < p.mesh.near.faces.length), 'version lointaine allégée');
  assert.ok(props.filter((p) => p.layer === 1).length >= 4, 'massifs fleuris');
  assert.ok(props.length >= 90, `${props.length} accessoires`);
  for (const t of [0, 4]) {
    const B = SX.envtBetes(t);
    assert.deepStrictEqual(new Set(B.map((b) => b.k)), new Set(['vache', 'mouton', 'cheval']));
    assert.ok(B.every((b) => b.x > PL.pre.x0 + 1 && b.x < PL.pre.x1 - 1 && b.z > PL.pre.z0 + 1 && b.z < PL.pre.z1 - 1), 'dans le pré');
  }
});

test('ENVT : sol découpé près de la caméra d\'accueil (une face qui passe derrière saute en entier)', () => {
  const near = (v) => Math.hypot(v[0] - 1.2, v[2] - 33.2) < 12;
  const layers = SX.envtSols().slice(1); // les champs lointains (sous tout le reste) peuvent sauter sans trou : le fond peint les remplace
  let n = 0;
  for (const m of layers.flat()) for (const f of m.faces) {
    const v = f.i.map((k) => m.verts[k]);
    if (!v.some(near)) continue;
    const ext = Math.max(Math.max(...v.map((p) => p[0])) - Math.min(...v.map((p) => p[0])), Math.max(...v.map((p) => p[2])) - Math.min(...v.map((p) => p[2])));
    assert.ok(ext <= 8.5, `face au sol de ${ext.toFixed(1)} m près de la caméra`); n++;
  }
  assert.ok(n > 20, `${n} faces de sol près de la caméra`);
});

test('ENVT : le drone tourne, descend et finit à hauteur de vélo dans l\'axe de l\'allée, sans traverser arbres ni bâtiments', () => {
  const p0 = SX.envtDroneCamera(1.5).pos, p1 = SX.envtDroneCamera(5).pos;
  assert.ok(p0[1] > 25 && p1[1] < 6, `de ${p0[1]} m à ${p1[1]} m`);
  assert.ok(Math.hypot(p1[0] - 1.2, p1[2] - 33.2) < 4, 'fin du drone près du point de vue de l\'accueil');
  const U = SX.envtUnits(), boxes = U.filter((u) => !u.props && u.layers.length).map((u) => {
    const v = u.layers[0].flatMap((m) => m.verts || []); return [0, 1, 2].map((k) => [Math.min(...v.map((p) => p[k])) - 1, Math.max(...v.map((p) => p[k])) + 1]);
  });
  const crowns = U.flatMap((u) => u.props || []).filter((p) => p.mesh && p.mesh.near).map((p) => p.mesh.c);
  for (let t = 1.5; t <= 5; t += 0.05) {
    const c = SX.envtDroneCamera(t).pos;
    assert.ok(!boxes.some((b) => b.every(([lo, hi], k) => c[k] > lo && c[k] < hi)), `dans un bâtiment à ${t.toFixed(2)} s`);
    assert.ok(crowns.every((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) > 4.5), `dans un arbre à ${t.toFixed(2)} s`);
  }
});

test('ENVT : soleil de face et de côté, ombres portées à l\'opposé, lumière dorée', () => {
  const L = SX.ENVT_SOLEIL;
  assert.ok(L[2] > 0.4 && L[1] > 0.4 && L[1] < 0.7, 'soleil assez bas, éclaire la façade d\'entrée');
  const o = SX.envtOmbreBoite(0, 0, 1, 1, 10), far = o.reduce((a, p) => (p[0] * -L[0] + p[1] * -L[2] > a[0] * -L[0] + a[1] * -L[2] ? p : a));
  assert.ok(far[0] * -L[0] + far[1] * -L[2] > 10, 'ombre longue, à l\'opposé du soleil');
  const { g, log } = recorder();
  SX.envtDecor(g, ACCUEIL, 7);
  const fills = log.filter((l) => l[0] === 'fillStyle').map((l) => l[1]);
  assert.ok(fills.some((c) => /^rgba\(52,34,78/.test(c)), 'ombres peintes');
  assert.ok(fills.some((c) => /^rgba\(255,170,70/.test(c)), 'voile doré');
});

test('ENVT : décor sans état (même image pour le même instant)', () => {
  const a = recorder(), b = recorder();
  envt.draw(a.g, 3.2, api()); envt.draw(b.g, 3.2, api());
  assert.deepStrictEqual(a.log, b.log);
  const c = recorder(), d = recorder();
  envt.draw(c.g, 7.3, api()); envt.draw(d.g, 7.3, api());
  assert.deepStrictEqual(c.log, d.log);
});
