// Modèles 3D : proportions, sobriété en faces, tenues, silhouettes génériques.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
for (const f of ['core', 'sprites', 'poly3d', 'models']) require(`../src/${f}.js`);
const M = SX.M;

const height = (m) => { let lo = Infinity, hi = -Infinity; for (const v of m.verts) { lo = Math.min(lo, v[1]); hi = Math.max(hi, v[1]); } return hi - Math.min(0, lo); };
const colors = (m) => m.faces.map((f) => f.c);

test('Sixtine debout mesure 1,55 à 1,75 m, en 400 faces au plus', () => {
  for (const outfit of ['chemise', 'sweat', 'noir', 'combi']) {
    const m = M.sixtine({ outfit });
    assert.ok(height(m) >= 1.55 && height(m) <= 1.75, `${outfit} : ${height(m)}`);
    assert.ok(m.faces.length <= 400, `${outfit} : ${m.faces.length} faces`);
  }
});

test('Sixtine en combinaison : bleu marine, sans chemise blanche, gant orange', () => {
  const c = colors(M.sixtine({ outfit: 'combi' }));
  assert.ok(c.includes('#2d3b54'));
  assert.ok(!c.includes('#f4f4f0'));
  assert.ok(c.includes('#e0812c'));
});

test('Sixtine en marche, assise, à vélo, tenant le t-shirt : modèles valides', () => {
  for (const o of [{ walk: 1 }, { sit: true }, { pedal: 2 }, { holdShirt: true, outfit: 'noir' }]) {
    const m = M.sixtine(o);
    assert.ok(m.faces.length > 50 && m.faces.length <= 400);
    for (const f of m.faces) for (const i of f.i) assert.ok(m.verts[i], 'sommet manquant');
  }
});

test('les chattes assises mesurent 0,25 à 0,35 m, en 450 faces au plus (détaillées), à leurs couleurs', () => {
  for (const who of ['bridget', 'bebe']) {
    const m = M.cat(who, { sit: true });
    assert.ok(height(m) >= 0.25 && height(m) <= 0.35, `${who} : ${height(m)}`);
    assert.ok(m.faces.length <= 450, `${who} : ${m.faces.length} faces`);
    assert.ok(colors(m).includes(SX.catPal[who].c));
  }
});

test('Nash mesure 0,55 à 0,75 m, en 200 faces au plus, avec son collier rouge', () => {
  const m = M.nash({ run: 0.5, wag: 1 });
  assert.ok(height(m) >= 0.55 && height(m) <= 0.75, `${height(m)}`);
  assert.ok(m.faces.length <= 200, `${m.faces.length} faces`);
  assert.ok(colors(m).includes('#d23a3a'));
});

test('silhouette générique : 60 faces au plus, couleurs fixées par la graine', () => {
  assert.ok(M.person(3).faces.length <= 60);
  assert.ok(M.person(3, { print: true, sit: true }).faces.length <= 60);
  assert.deepStrictEqual(colors(M.person(3)), colors(M.person(3)));
  assert.notDeepStrictEqual(colors(M.person(3)), colors(M.person(4)));
});

test('tiles : sol découpé en dalles, une face par dalle', () => {
  const t = M.tiles(0, 4, 0, 2, 1, '#808080');
  assert.strictEqual(t.faces.length, 8);
  for (const v of t.verts) assert.strictEqual(v[1], 0);
});

test('conf : Sixtine timide (conf 0) penche la tête en avant, plus que confiante (conf 1)', () => {
  const headFront = (m) => { let z = -Infinity; for (const v of m.verts) if (v[1] > 1.45) z = Math.max(z, v[2]); return z; };
  assert.ok(headFront(M.sixtine({ conf: 0 })) > headFront(M.sixtine({ conf: 1 })) + 0.03);
});

test('immeuble haussmannien : 400 faces au plus, fenêtres allumées selon la part demandée', () => {
  const h = M.haussmann(20, 14, { seed: 3, lit: 0.3 });
  const n = h.base.faces.length + h.decals.faces.length + h.top.faces.length;
  assert.ok(n <= 400, `${n} faces`);
  const lit = (o) => o.decals.faces.filter((f) => f.e).length;
  assert.strictEqual(lit(M.haussmann(20, 14, { seed: 3, lit: 0 })), 0);
  assert.ok(lit(M.haussmann(20, 14, { seed: 3, lit: 0.3 })) > 0);
  assert.ok(lit(M.haussmann(20, 14, { seed: 3, lit: 0.6 })) > lit(M.haussmann(20, 14, { seed: 3, lit: 0.3 })));
});

test('chats génériques (robe tirée de la graine), poses, batterie et guitare', () => {
  const a = M.cat(7), b = M.cat(7), p = M.cat(7, { pose: 'paws' });
  assert.deepStrictEqual(a.faces.map((f) => f.c), b.faces.map((f) => f.c));
  assert.ok(p.faces.length > a.faces.length, 'pattes levées');
  assert.ok(M.cat(3, { lite: true }).faces.length <= 40, 'chat lointain simplifié');
  assert.ok(M.drums(0).faces.length <= 120);
  assert.ok(M.guitar().faces.length <= 60);
});

test('vélo et avions : légers ; le Beluga a une bosse plus haute que l\'A380 ; l\'A350 a deux réacteurs', () => {
  assert.ok(M.bike(0).faces.length <= 250);
  const a = M.plane('a380'), b = M.plane('beluga'), c = M.plane('a350');
  assert.ok(a.faces.length <= 200 && b.faces.length <= 200 && c.faces.length <= 200);
  const nacelles = (m) => m.faces.filter((f) => f.c === '#b9c2cc').length;
  assert.strictEqual(nacelles(a), 2 * nacelles(c));
  const top = (m) => Math.max(...m.verts.map((v) => v[1])), len = (m) => { const z = m.verts.map((v) => v[2]); return Math.max(...z) - Math.min(...z); };
  assert.ok(top(b) / len(b) > top(a) / len(a));
});


test('arbre 3D : tronc, charpentières, houppier en touffes de trois verts, léger', () => {
  const a = M.arbre({ seed: 2 }), cols = new Set(a.faces.map((f) => f.c));
  assert.ok(cols.size >= 4, [...cols].join(' '));
  assert.ok(a.faces.length >= 60 && a.faces.length <= 130, `faces : ${a.faces.length}`);
});

test('marche de Sixtine : le genou se plie quand la jambe revient vers l\'avant', () => {
  const minY = (walk) => { const m = M.sixtine({ walk }); return m; };
  const straight = M.sixtine({}), bent = minY(Math.PI); // cos(π) = −1 : la jambe droite oscille vers l'avant
  const shoe = (m) => m.faces.filter((f) => f.c === '#ffffff').flatMap((f) => f.i.map((k) => m.verts[k][1]));
  assert.ok(Math.max(...shoe(bent)) > Math.max(...shoe(straight)) + 0.08, 'un pied se lève, genou plié');
});

test('Nash debout en kung-fu : plus haut qu\'à quatre pattes, kimono blanc, ceinture noire ; chattes détaillées (moustaches, queue en anneaux)', () => {
  const h = (m) => Math.max(...m.verts.map((v) => v[1]));
  const d = M.nash({ kungfu: true, debout: true, walk: 1 }), q = M.nash({ kungfu: true });
  assert.ok(h(d) > h(q) * 1.3, `${h(d)} contre ${h(q)}`);
  const cols = new Set(d.faces.map((f) => f.c));
  for (const c of ['#f6f6f2', '#141414']) assert.ok(cols.has(c), c);
  assert.ok(M.cat('bridget').faces.length > M.cat(3).faces.length * 2);
  assert.ok(new Set(M.cat('bebe').faces.map((f) => f.c)).has('#f4f2ea'), 'moustaches');
});
