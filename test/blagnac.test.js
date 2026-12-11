// Blagnac : budget de faces, avions posés sur la piste, décor riche (halls, aérogare, tour), avion en assemblage visible, aucun nom de marque.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
globalThis.SX = {};
for (const f of ['core', 'text', 'copy', 'sprites', 'overlay', 'poly3d', 'models', 'scenes/registry', 'scenes/09b-blagnac']) require(`../src/${f}.js`);
const noop = () => {};
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : String(k).startsWith('create') ? () => ({ addColorStop: noop }) : k === 'measureText' ? () => ({ width: 10 }) : noop), set: (o, k, v) => { o[k] = v; return true; } });
const api = { assets: {}, audio: { sfx: noop }, particles: { burst: noop }, fired: new Set(), still: true };
const sc = SX.scenes.find((s) => s.id === 'blagnac'), P = SX.P3;

test('Blagnac : entre 1 200 et 4 000 faces dessinées par image', () => {
  let lo = Infinity, hi = 0;
  for (let t = 0; t <= sc.duration; t += 0.1) { SX.facesDrawn = 0; sc.draw(ctx, t, api); lo = Math.min(lo, SX.facesDrawn); hi = Math.max(hi, SX.facesDrawn); }
  assert.ok(hi <= 4000, `au plus ${hi} faces`);
  assert.ok(lo >= 1200, `au moins ${lo} faces : scène détaillée`);
});

test('Blagnac : les roues de l\'A350 touchent la piste au toucher et y restent en freinant', () => {
  const bas = (t) => Math.min(...P.transform(SX.M.a350(), SX.blagnacPose(t)).verts.map((v) => v[1]));
  assert.ok(bas(SX.BLAGNAC_TOUCHER - 1) > 1, 'en l\'air avant');
  for (const t of [SX.BLAGNAC_TOUCHER, SX.BLAGNAC_TOUCHER + 0.6, SX.BLAGNAC_TOUCHER + 2]) assert.ok(Math.abs(bas(t)) < 0.05, `roues à ${bas(t).toFixed(3)} à ${t} s`);
});

test('Blagnac : l\'avion en assemblage se voit par la porte ouverte du grand hall au moment du toucher', () => {
  for (const t of [2.6, 3.5]) {
    const q = P.project([14, 1.5, -58], SX.blagnacCamera(t));
    assert.ok(q && q[0] > 0 && q[0] < SX.W && q[1] > 0 && q[1] < SX.H, `à ${t} s : ${q}`);
  }
});

test('Blagnac : aucun nom de constructeur, de compagnie ni d\'aéroport dans la scène et les modèles d\'avion', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/scenes/09b-blagnac.js'), 'utf8');
  assert.doesNotMatch(src, /airbus|air france|lufthansa|beluga ?xl|fillText|SX\.text\(/i);
  assert.doesNotMatch(SX.copy.bienvenue, /airbus|blagnac/i);
});
