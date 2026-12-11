// Pédalage de Sixtine : cinématique inverse, pieds sur les pédales, vélo à la même phase.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
for (const f of ['core', 'sprites', 'poly3d', 'models']) require(`../src/${f}.js`);
const M = SX.M;
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const PHASES = Array.from({ length: 16 }, (_, i) => i * Math.PI / 8 + 0.1);

test('pédalage : la semelle reste sur la pédale (moins de 3 cm), à toutes les phases', () => {
  for (const th of PHASES) for (const L of SX.pedalPose(th).legs) {
    const pedal = SX.pedalAt(th, L.side).map((v, k) => v - SX.BIKE.ride[k]); // pédale du vélo, dans le repère de Sixtine
    assert.ok(d(L.ball, pedal) < 0.03, `phase ${th.toFixed(2)}, côté ${L.side} : ${d(L.ball, pedal)}`);
  }
});

test('pédalage : cuisse et tibia de longueur constante, hanche fixe', () => {
  const hips = SX.pedalPose(0).legs.map((L) => L.hip);
  for (const th of PHASES) SX.pedalPose(th).legs.forEach((L, i) => {
    assert.ok(Math.abs(d(L.hip, L.knee) - SX.LEG.thigh) < 1e-6, 'cuisse');
    assert.ok(Math.abs(d(L.knee, L.ankle) - SX.LEG.shin) < 1e-6, 'tibia');
    assert.ok(d(L.hip, hips[i]) < 1e-9, 'hanche');
  });
});

test('pédalage : genou devant la ligne hanche-cheville, ni tendu à fond ni replié', () => {
  for (const th of PHASES) for (const L of SX.pedalPose(th).legs) {
    const u = [L.ankle[1] - L.hip[1], L.ankle[2] - L.hip[2]], k = [L.knee[1] - L.hip[1], L.knee[2] - L.hip[2]];
    assert.ok(u[0] * k[1] - u[1] * k[0] < -0.02, `genou devant à ${th.toFixed(2)}`); // le genou est du côté +z de la ligne
    const a = Math.acos(((L.hip[0] - L.knee[0]) * (L.ankle[0] - L.knee[0]) + (L.hip[1] - L.knee[1]) * (L.ankle[1] - L.knee[1]) + (L.hip[2] - L.knee[2]) * (L.ankle[2] - L.knee[2])) / SX.LEG.thigh / SX.LEG.shin) * 180 / Math.PI;
    assert.ok(a > 55 && a < 155, `angle du genou ${a.toFixed(0)}° à ${th.toFixed(2)}`);
  }
});

test('pédalage : pédales opposées, mains aux poignées, bras presque tendus', () => {
  for (const th of PHASES) {
    const [g, r] = [SX.pedalAt(th, -1), SX.pedalAt(th, 1)], bb = SX.BIKE.bb;
    assert.ok(Math.abs(g[1] - bb[1] + (r[1] - bb[1])) < 1e-9 && Math.abs(g[2] - bb[2] + (r[2] - bb[2])) < 1e-9, 'à 180°');
    for (const A of SX.pedalPose(th).arms) {
      const reach = d(A.shoulder, A.hand);
      assert.ok(reach > 0.45 && reach < 0.54, `bras : ${reach}`);
    }
  }
});

test('vélo : manivelles à la phase demandée, par défaut liée aux roues ; modèles légers', () => {
  const pedalFaces = (m) => m.faces.filter((f) => f.c === '#26262b');
  const low = (m) => Math.min(...pedalFaces(m).flatMap((f) => f.i.map((i) => m.verts[i][1])));
  assert.ok(low(M.bike(0, 0)) < low(M.bike(0, Math.PI / 2)) - 0.1, 'pédale de droite en bas à la phase 0');
  assert.deepStrictEqual(M.bike(2).verts, M.bike(2, 2 * SX.BIKE.R / SX.BIKE.dev).verts);
  assert.ok(M.bike(1, 1).faces.length <= 250);
  assert.ok(M.sixtine({ pedal: 1 }).faces.length <= 750);
});
