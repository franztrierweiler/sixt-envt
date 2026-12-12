// Modèles 3D : proportions, sobriété en faces, tenues, silhouettes génériques.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
for (const f of ['core', 'sprites', 'poly3d', 'models']) require(`../src/${f}.js`);
const M = SX.M;

const height = (m) => { let lo = Infinity, hi = -Infinity; for (const v of m.verts) { lo = Math.min(lo, v[1]); hi = Math.max(hi, v[1]); } return hi - Math.min(0, lo); };
const colors = (m) => m.faces.map((f) => f.c);

test('Sixtine debout mesure 1,55 à 1,75 m, en 650 faces au plus (visage détaillé)', () => {
  for (const outfit of ['chemise', 'sweat', 'noir', 'combi']) {
    const m = M.sixtine({ outfit });
    assert.ok(height(m) >= 1.55 && height(m) <= 1.75, `${outfit} : ${height(m)}`);
    assert.ok(m.faces.length <= 650, `${outfit} : ${m.faces.length} faces`);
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
    assert.ok(m.faces.length > 50 && m.faces.length <= 750, `${JSON.stringify(o)} : ${m.faces.length} faces`);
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

test('Nash mesure 0,55 à 0,75 m, détaillé en 600 faces au plus, allégé (lite) en 230, avec son collier rouge', () => {
  const m = M.nash({ run: 0.5, wag: 1 }), l = M.nash({ run: 0.5, wag: 1, lite: true });
  for (const x of [m, l]) assert.ok(height(x) >= 0.55 && height(x) <= 0.75, `${height(x)}`);
  assert.ok(m.faces.length <= 600, `${m.faces.length} faces`);
  assert.ok(l.faces.length <= 230, `lite : ${l.faces.length} faces`);
  for (const x of [m, l]) assert.ok(colors(x).includes('#d23a3a'));
  assert.ok(colors(m).includes('#e8707e'), 'langue');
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

test('vélo et avions : légers ; le Beluga a une bosse plus haute que l\'A380 et l\'A350', () => {
  assert.ok(M.bike(0).faces.length <= 250);
  const a = M.plane('a380'), b = M.plane('beluga'), c = M.plane('a350');
  assert.ok(a.faces.length <= 200 && b.faces.length <= 800 && c.faces.length <= 900, `${a.faces.length} ${b.faces.length} ${c.faces.length}`);
  assert.ok(M.a350({ lite: true }).faces.length <= 400 && M.a350({ chantier: true }).faces.length <= 600);
  const top = (m) => Math.max(...m.verts.map((v) => v[1])), len = (m) => { const z = m.verts.map((v) => v[2]); return Math.max(...z) - Math.min(...z); };
  assert.ok(top(b) / len(b) > top(a) / len(a));
  const fus = (m) => Math.max(...m.verts.filter((v) => Math.abs(v[2]) < 2 && Math.abs(v[0]) < 0.7).map((v) => v[1])); // dessus du fuselage, au milieu
  assert.ok(fus(b) > 2 * fus(c), `soute bombée : ${fus(b)} contre ${fus(c)}`);
});

test('A350 : deux réacteurs, masque noir du pare-brise, hublots, ailettes recourbées, trains à 6 + 6 + 2 roues posés au sol', () => {
  const c = M.a350(), n = (m, col) => m.faces.filter((f) => f.c === col).length;
  assert.strictEqual(n(c, '#262a31'), 2, 'deux soufflantes');
  assert.strictEqual(n(c, '#22252a'), 14 * 9, '14 roues');
  const masque = c.faces.filter((f) => f.c === '#121519').map((f) => f.i.map((k) => c.verts[k]));
  assert.ok(masque.length >= 6 && masque.every((vs) => vs.every((v) => v[2] > 2.9 && v[1] > -0.1)), 'masque à l\'avant, au-dessus de l\'axe');
  assert.ok(n(c, '#34404c') >= 10, 'rangées de hublots');
  const bout = c.verts.filter((v) => Math.abs(v[0]) > 3.7), saumon = -0.2 + 0.07 * 3.55;
  assert.ok(Math.max(...bout.map((v) => v[1])) > saumon + 0.35, 'ailettes relevées');
  assert.ok(Math.abs(Math.min(...c.verts.map((v) => v[1])) + 0.62) < 0.01, 'roues en y = -0,62');
  assert.ok(c.faces.some((f) => f.e && f.c === '#ff3b30') && c.faces.some((f) => f.e && f.c === '#2fd35a'), 'feux de navigation');
  assert.strictEqual(n(M.a350({ chantier: true }), '#262a31'), 0, 'en assemblage : sans moteurs');
});

test('Beluga : poste bas sous la bosse, yeux et sourire peints, ailettes d\'empennage, deux réacteurs, roues au sol', () => {
  const b = M.beluga(), n = (col) => b.faces.filter((f) => f.c === col).length;
  assert.strictEqual(n('#262a31'), 2, 'deux soufflantes');
  assert.strictEqual(n('#22252a'), 10 * 9, '4 + 4 + 2 roues');
  assert.ok(n('#1d3c78') >= 3, 'sourire');
  const vitres = b.faces.filter((f) => f.c === '#121519' && f.i.every((k) => b.verts[k][2] > 3.29)).flatMap((f) => f.i.map((k) => b.verts[k]));
  const bosse = Math.max(...b.verts.map((v) => v[1]));
  assert.ok(vitres.length && Math.max(...vitres.map((v) => v[1])) < bosse / 3, 'poste bien plus bas que le sommet de la soute');
  assert.ok(b.verts.some((v) => Math.abs(v[0]) > 1.3 && v[1] > 0.55 && v[2] < -3.3), 'ailettes verticales en bout d\'empennage');
  assert.ok(Math.abs(Math.min(...b.verts.map((v) => v[1])) + 0.62) < 0.01, 'roues en y = -0,62');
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
