// DaftCat (scène matrice) : chats DJ 3D détaillés, gros plans des masques, afficheur à points.
const test = require('node:test');
const assert = require('node:assert');
require('../tools/load.js')();

const api = () => ({ audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} });
// Canevas factice qui note les couleurs remplies et les opacités.
function fauxCanevas() {
  const fills = [], alphas = [];
  const g = new Proxy({ fillStyle: '#000', globalAlpha: 1 }, {
    get: (o, k) => (k in o ? o[k] : k === 'fill' || k === 'fillRect' ? () => { fills.push(o.fillStyle); alphas.push(o.globalAlpha); } : k === 'measureText' ? () => ({ width: 5 }) : () => ({ addColorStop() {} })),
    set: (o, k, v) => { o[k] = v; return true; },
  });
  return { g, fills, alphas };
}

test('chats DJ : maillage détaillé, au plus 1 700 faces par chat', () => {
  for (const h of ['argent', 'or']) {
    const n = SX.M.djCat(h).faces.length;
    assert.ok(n >= 1200 && n <= 1700, `${h} : ${n} faces`);
  }
});

test('chats DJ : casque lisse (au moins 400 facettes), LED animées, hochement', () => {
  for (const h of ['argent', 'or']) {
    const a = SX.M.djCat(h, { nod: 0, led: 0 }), b = SX.M.djCat(h, { nod: 0.2, led: 1 });
    const body = SX.M.djCat.cache[h].faces.length;
    assert.ok(a.faces.length - body >= 400, `${h} : ${a.faces.length - body} faces pour la tête`);
    const led = (m) => m.faces.filter((f) => f.e).map((f) => f.c).join();
    assert.notStrictEqual(led(a), led(b), `${h} : LED qui changent`);
    assert.notDeepStrictEqual(a.verts[a.verts.length - 1], b.verts[b.verts.length - 1], `${h} : la tête hoche`);
    assert.deepStrictEqual(a.verts[0], b.verts[0], `${h} : le corps reste immobile`);
    const p0 = a.casque(0, Math.PI / 2), p1 = b.casque(0, Math.PI / 2);
    assert.ok(p1[1] < p0[1], 'le point du casque suit le hochement');
  }
});

test('chats DJ : coutures, col, revers, fermeture, poches, gants à doigts', () => {
  for (const h of ['argent', 'or']) {
    const cs = new Set(SX.M.djCat(h).faces.map((f) => f.c));
    for (const c of ['#0b0b0d', '#2a2a30', '#5a5a62', '#0e0e10', '#8a7040', '#e89aa8']) assert.ok(cs.has(c), `${h} : ${c}`);
  }
});

test('matrice : au plus 4 000 faces par image pendant le plan des chats 3D', () => {
  const m = SX.scenes.find((s) => s.id === 'matrice');
  for (const t of [2, 3.6, 5, 7.5, 9.9]) {
    SX.facesDrawn = 0;
    m.draw(fauxCanevas().g, t, api());
    assert.ok(SX.facesDrawn > 1000 && SX.facesDrawn <= 4000, `${t} s : ${SX.facesDrawn} faces`);
  }
});

test('gros plans : masque, tête de chat en légère transparence, pelage et casque argent visibles', () => {
  const m = SX.scenes.find((s) => s.id === 'matrice');
  for (const [t, who, casque] of [[0.5, 'bridget', '#c9ced6'], [1.5, 'bebe', '#d9b44a']]) {
    const { g, fills, alphas } = fauxCanevas();
    m.draw(g, t, api());
    const k = fills.indexOf(SX.PELAGES[who].c);
    assert.ok(k >= 0 && fills.includes(casque), `${who} : pelage et casque`);
    assert.ok(alphas[k] >= 0.1 && alphas[k] <= 0.35, `${who} : tête en transparence (alpha ${alphas[k]})`);
    assert.ok(fills.includes('#e89aa8'), `${who} : oreilles de chat sur le casque`);
  }
});

test('gros plans : « Daftcat 1 » puis « Daftcat 2 » sur un afficheur à points, lettres allumées une à une', () => {
  assert.deepStrictEqual(SX.copy.daftcatNoms, ['Daftcat 1', 'Daftcat 2']);
  for (const s of SX.copy.daftcatNoms) for (const ch of s) assert.ok(SX.matriceGlyphes[ch], `glyphe ${ch}`);
  const allumes = (t, rgb) => { const { g, fills } = fauxCanevas(); SX.scenes.find((s) => s.id === 'matrice').draw(g, t, api()); return fills.filter((c) => c === `rgb(${rgb})`).length; };
  assert.ok(allumes(0.2, '140,235,255') < allumes(0.7, '140,235,255'), 'argent : de plus en plus de points allumés');
  assert.ok(allumes(1.7, '255,190,70') > 0, 'or : afficheur ambré');
  const { g, fills } = fauxCanevas();
  SX.matriceAfficheur(g, 'D', 0, 0, 2, 0, '1,2,3');
  assert.ok(fills.length === 35 && fills.every((c) => c === 'rgba(1,2,3,0.07)'), 'points éteints visibles, atténués');
});
