// Visage de Sixtine : traits présents, symétriques, toujours peints par-dessus le crâne ; cheveux longs ; budget de faces.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
for (const f of ['core', 'sprites', 'poly3d', 'models']) require(`../src/${f}.js`);
const M = SX.M, P = SX.P3;

const SKIN = '#f1cdb8', HAIRS = ['#3a2216', '#472a1b', '#5c3926'];
const TRAITS = { blanc: '#fbf8f3', iris: '#6e4b2a', pupille: '#1b110d', reflet: '#fffdf6', cils: '#22150e', sourcil: '#4a2c1e', levres: '#c96f78', sourire: '#7c2f3a', joue: '#eeada0', narine: '#a86a5e' };
const centre = (m, f) => [0, 1, 2].map((k) => f.i.reduce((s, i) => s + m.verts[i][k], 0) / f.i.length);

test('visage : yeux (blanc, iris, pupille, reflet, cils), sourcils, lèvres, sourire, joues roses, narines', () => {
  const m = M.sixtine({}), cols = m.faces.map((f) => f.c);
  for (const [nom, c] of Object.entries(TRAITS)) assert.ok(cols.includes(c), nom);
  const lite = M.sixtine({ lod: true }).faces.map((f) => f.c);
  for (const c of [TRAITS.blanc, TRAITS.iris, TRAITS.cils, TRAITS.levres]) assert.ok(lite.includes(c), `niveau de détail réduit : ${c}`);
});

test('visage : deux yeux symétriques, à hauteur du milieu de la tête, tournés vers l\'avant', () => {
  const m = M.sixtine({});
  const yeux = m.faces.filter((f) => f.c === TRAITS.blanc).map((f) => centre(m, f)).sort((a, b) => a[0] - b[0]);
  assert.strictEqual(yeux.length, 2);
  assert.ok(Math.abs(yeux[0][0] + yeux[1][0]) < 1e-3 && yeux[1][0] > 0.025 && yeux[1][0] < 0.045, `écart ${yeux[1][0]}`);
  for (const y of yeux) assert.ok(y[1] > 1.52 && y[1] < 1.56 && y[2] > 0.06, `œil en ${y}`);
  const bouche = centre(m, m.faces.find((f) => f.c === TRAITS.levres));
  assert.ok(Math.abs(bouche[0]) < 1e-3 && bouche[1] < yeux[0][1] - 0.05, 'bouche sous les yeux');
});

// Mêmes règles que P3.render : face visible, profondeur moyenne de ses sommets.
function vues(m, cam) {
  const out = [];
  for (const f of m.faces) {
    const q = f.i.map((i) => P.project(m.verts[i], cam));
    if (q.some((p) => !p)) continue;
    const [w0, w1, w2] = f.i.map((i) => m.verts[i]);
    let n = [(w1[1] - w0[1]) * (w2[2] - w0[2]) - (w1[2] - w0[2]) * (w2[1] - w0[1]), (w1[2] - w0[2]) * (w2[0] - w0[0]) - (w1[0] - w0[0]) * (w2[2] - w0[2]), (w1[0] - w0[0]) * (w2[1] - w0[1]) - (w1[1] - w0[1]) * (w2[0] - w0[0])];
    const c = centre(m, f), t = [cam.pos[0] - w0[0], cam.pos[1] - w0[1], cam.pos[2] - w0[2]];
    if (f.ci !== undefined) {
      const k = m.verts[f.ci];
      if (n[0] * (c[0] - k[0]) + n[1] * (c[1] - k[1]) + n[2] * (c[2] - k[2]) < 0) n = n.map((v) => -v);
      if (n[0] * t[0] + n[1] * t[1] + n[2] * t[2] <= 0) continue;
    }
    out.push({ c: f.c, q, depth: q.reduce((s, p) => s + p[2], 0) / q.length });
  }
  return out;
}
const dedans = (pt, q) => { let ins = false; for (let a = 0, b = q.length - 1; a < q.length; b = a++) if ((q[a][1] > pt[1]) !== (q[b][1] > pt[1]) && pt[0] < (q[b][0] - q[a][0]) * (pt[1] - q[a][1]) / (q[b][1] - q[a][1]) + q[a][0]) ins = !ins; return ins; };

test('tri du peintre : chaque trait du visage passe devant la peau qu\'il recouvre, de face et de trois quarts', () => {
  const m = M.sixtine({}), traits = new Set(Object.values(TRAITS));
  for (const a of [-0.45, -0.2, 0, 0.2, 0.45]) for (const h of [1.45, 1.6]) {
    const cam = P.camera([Math.sin(a) * 1.2, h, Math.cos(a) * 1.2], [0, 1.53, 0], 30);
    const v = vues(m, cam), peau = v.filter((f) => f.c === SKIN);
    let vus = 0;
    for (const d of v.filter((f) => traits.has(f.c))) {
      const pt = [d.q.reduce((s, p) => s + p[0], 0) / d.q.length, d.q.reduce((s, p) => s + p[1], 0) / d.q.length];
      const dessous = peau.filter((s) => dedans(pt, s.q) && s.depth < d.depth);
      assert.strictEqual(dessous.length, 0, `${d.c} caché par la peau (angle ${a}, hauteur ${h})`);
      vus++;
    }
    assert.ok(vus >= 12, `${vus} traits visibles`);
  }
});

test('cheveux longs, jusqu\'au milieu du dos, sans traverser le buste', () => {
  for (const o of [{}, { conf: 0 }, { walk: 1 }]) {
    const m = M.sixtine(o), pts = m.faces.filter((f) => HAIRS.includes(f.c)).flatMap((f) => f.i.map((i) => m.verts[i]));
    assert.ok(Math.min(...pts.map((p) => p[1])) < 1.22, 'longueur');
    assert.ok(Math.max(...pts.map((p) => p[1])) < 1.7, 'hauteur');
    for (const [x, y, z] of pts) if (y > 1.0 && y < 1.3) { // buste : tronc de cône elliptique de 0,98 à 1,32 m
      const r = 0.14 + 0.04 * (y - 0.98) / 0.34;
      assert.ok((x / (r * 1.05)) ** 2 + (z / (r * 0.62)) ** 2 > 0.85, `mèche dans le buste en ${[x, y, z].map((v) => v.toFixed(3))}`);
    }
  }
});

test('budget : visage détaillé en 650 faces au plus ; le niveau de détail réduit (lod) en retire au moins 80', () => {
  const n = M.sixtine({}).faces.length, l = M.sixtine({ lod: true }).faces.length;
  assert.ok(n <= 650, `${n} faces`);
  assert.ok(l <= n - 80, `lod : ${l} faces`);
});
