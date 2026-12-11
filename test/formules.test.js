// Formules qui jaillissent, matrice qui se diagonalise, terminal Python, cour d'honneur aux saisons.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
require('../tools/load.js')();

// Contexte espion : relève les textes et les couleurs des rectangles.
function spy() {
  const texts = [], rects = [];
  const o = { texts, rects, fillStyle: '#000', globalAlpha: 1 };
  return new Proxy(o, {
    get: (t, k) => (k in t ? t[k] : k === 'fillText' ? (s, x, y) => texts.push([String(s), x, y]) : k === 'fillRect' ? (x, y, w, h) => rects.push([t.fillStyle, x, y, w, h]) : k === 'fill' ? () => rects.push([t.fillStyle]) : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : () => ({ addColorStop() {} })),
    set: (t, k, v) => { t[k] = v; return true; },
  });
}

test('formules : cinq familles, beaucoup de chimie, une couleur par famille', () => {
  const kinds = new Set(SX.copy.formules.map((f) => f.k));
  assert.deepStrictEqual([...kinds].sort(), ['algebre', 'bio', 'chimie', 'maths', 'physique']);
  assert.ok(SX.copy.formules.filter((f) => f.k === 'chimie').length >= 6);
  assert.deepStrictEqual(SX.KIND_COLOR, { maths: '#7fd6ff', algebre: '#b69cff', physique: '#ffd34e', chimie: '#7cf0a0', bio: '#ff9fb8' });
});

test('formules : rien à l\'instant 0, au moins 4 à 3 s au rythme de 2 par seconde', () => {
  assert.strictEqual(SX.drawFormulas(spy(), 160, 100, 0, 2), 0);
  assert.ok(SX.drawFormulas(spy(), 160, 100, 3, 2) >= 4);
});

test('matrice : diagonalisée à la fin (des 0 hors de la diagonale)', () => {
  const g = spy();
  SX.drawMatrix(g, 100, 50, 1);
  assert.ok(g.texts.filter(([s]) => s === '0').length >= 6);
});

test('terminal Python : 30 caractères par seconde, tout est tapé au bout de 99 s', () => {
  const g = spy();
  SX.drawTerminal(g, 10, 10, 99);
  assert.ok(g.texts.some(([s]) => s.includes('vp = np.linalg.eig(A)')));
  const g2 = spy();
  SX.drawTerminal(g2, 10, 10, 0.5);
  assert.ok(g2.texts.map(([s]) => s).join('').length <= 16);
});

test('cour d\'honneur : la part des fenêtres allumées suit litWindows', () => {
  const n = SX.courFenetres();
  const g = spy();
  SX.cour(g, 0, { season: 1, night: 1, litWindows: 0.5 });
  const lit = g.rects.filter(([c]) => c === '#ffd98a').length;
  assert.ok(Math.abs(lit - n / 2) <= 1, `${lit} sur ${n}`);
  const g0 = spy();
  SX.cour(g0, 0, { season: 3, night: 0, litWindows: 0 });
  assert.strictEqual(g0.rects.filter(([c]) => c === '#ffd98a').length, 0);
});

test('plans courSup (8 s) et speNuit (7 s), ADN et molécule légers', () => {
  const ids = (id) => SX.scenes.find((s) => s.id === id);
  assert.deepStrictEqual([ids('courSup').duration, ids('courSup').order, ids('speNuit').duration, ids('speNuit').order], [8, 2, 7, 5]);
  assert.ok(SX.M.dna(0).faces.length <= 200);
  assert.ok(SX.M.molecule(0).faces.length <= 200);
});

test('cour d\'honneur détaillée d\'après les photos : menuiseries blanches, géraniums, chaînages de brique, pots, buis, balustrade', () => {
  const fills = [], o = { fillStyle: '#000' };
  const g = new Proxy(o, {
    get: (t, k) => (k in t ? t[k] : k === 'fill' ? () => fills.push(t.fillStyle) : k === 'fillRect' ? () => fills.push(t.fillStyle) : k === 'measureText' ? () => ({ width: 5 }) : () => ({ addColorStop() {} })),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  SX.cour(g, 0, { season: 3, night: 0, litWindows: 0 });
  for (const c of ['#f2efe6', '#d2342e', '#a8553a', '#c06a3a', '#5d6673']) assert.ok(fills.includes(c), `couleur ${c}`);
  assert.ok(SX.courBuis().length >= 40, `buis : ${SX.courBuis().length}`);
  assert.ok(fills.length >= 1200, `formes dessinées : ${fills.length}`);
});

test('cour d\'honneur : les fenêtres des ailes suivent la perspective (bords haut et bas fuyants, largeur qui diminue au fond)', () => {
  const ailes = [...Array(SX.courFenetres()).keys()].map(SX.courFenetre).filter((w) => w.q);
  assert.strictEqual(ailes.length, 24);
  for (const w of ailes) {
    const [a, b, c, d] = w.q; // haut gauche, haut droit, bas droit, bas gauche (dans le sens de l'aile)
    const sl = (p, q) => (q[1] - p[1]) / (q[0] - p[0]);
    assert.ok(Math.abs(sl(a, b) - sl(d, c)) > 0.05, 'bords haut et bas qui convergent vers le point de fuite');
    assert.ok(Math.abs((c[1] - b[1]) - (d[1] - a[1])) > 0.3, 'hauteurs différentes aux deux bords');
  }
});

test('arbres 2D : tronc évasé, ramure en fourches (visible en hiver), houppier en touffes à trois tons', () => {
  const rec = () => { const r = { strokes: 0, fills: new Set() }; r.g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'stroke' ? () => r.strokes++ : k === 'fill' || k === 'fillRect' ? () => r.fills.add(o.fillStyle) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); return r; };
  const hiver = rec(); SX.arbre2D(hiver.g, { x: 100, y: 120, h: 60, w: 40, leaf: '#3f7a34', dens: 0, seed: 1 });
  assert.ok(hiver.strokes >= 30, `branches : ${hiver.strokes}`);
  assert.ok(!hiver.fills.has('#3f7a34'), 'pas de feuilles en hiver');
  const ete = rec(); SX.arbre2D(ete.g, { x: 100, y: 120, h: 60, w: 40, leaf: '#3f7a34', dens: 1, seed: 1 });
  assert.ok(ete.fills.has('#3f7a34') && ete.fills.size >= 5, [...ete.fills].join(' '));
});

test('cour : fenêtres des ailes espacées en vraie perspective ; feuilles qui tombent en automne', () => {
  const ailes = [...Array(SX.courFenetres()).keys()].map(SX.courFenetre).filter((w) => w.q && w.wing.sd < 0 && w.wing.v0 === 0.12);
  const larg = ailes.map((w) => w.wing.ub - w.wing.ua);
  for (let k = 1; k < larg.length; k++) assert.ok(larg[k] > larg[k - 1] * 1.05, 'plus larges en approchant');
  const ec = ailes.slice(1).map((w, k) => w.wing.u - ailes[k].wing.u);
  for (let k = 1; k < ec.length; k++) assert.ok(ec[k] > ec[k - 1], 'plus espacées en approchant');
  assert.ok(SX.courFeuilles(1, 1).length >= 100 && SX.courFeuilles(1, 0).length === 0);
  const a = SX.courFeuilles(1, 1)[0], b = SX.courFeuilles(1.3, 1)[0];
  assert.ok(b.y > a.y, 'elles tombent');
});
