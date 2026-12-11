// Rames du quai, de type MF67 : caisse détaillée, intérieur visible à travers les vitres, voyageurs flous.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = globalThis.SX || {};
const noop = () => {};
require('../tools/load.js')();
const quai = () => SX.scenes.find((s) => s.id === 'quai');
const tags = (meshes) => meshes.flatMap((m) => m.faces.map((f) => f.k)).filter(Boolean);
const count = (meshes, k) => tags(meshes).filter((x) => x === k).length;

test('rame MF67 : vitres encadrées, portes à deux vantaux avec hublots et poignées', () => {
  const R = SX.quaiRame(false), plan = SX.RAME.PLAN;
  const portes = plan.filter((s) => s.type === 'porte').length, baies = plan.filter((s) => s.type === 'baie').length;
  assert.strictEqual(portes, 16, 'quatre portes par voiture, quatre voitures');
  assert.strictEqual(R.fenetres.filter((f) => !f.hublot).length, 2 * baies, 'deux vitres par baie');
  assert.strictEqual(R.fenetres.filter((f) => f.hublot).length, 2 * portes, 'un hublot par vantail');
  assert.ok(count(R.details, 'cadre') >= 4 * 2 * baies, 'joint autour de chaque vitre');
  assert.strictEqual(count(R.details, 'vantaux'), portes, 'joint central entre les deux vantaux');
  assert.ok(count(R.relief, 'poignee-porte') >= 2 * portes * 6, 'une poignée par vantail');
});

test('rame MF67 : intérieur éclairé, sièges, barres, poignées suspendues, voyageurs', () => {
  const R = SX.quaiRame(false);
  assert.ok(count(R.parois, 'eclairage') >= 40, 'rampes lumineuses au plafond');
  assert.ok(R.parois.some((m) => m.faces.some((f) => f.k === 'eclairage' && f.e)), 'émissives');
  assert.ok(count(R.mobilier, 'siege') >= 12 * 8 * 3, 'banquettes en vis-à-vis');
  assert.ok(count(R.mobilier, 'barre') >= 40 * 3, 'barres de maintien');
  assert.ok(count(R.mobilier, 'poignee') >= 100, 'poignées suspendues');
  assert.ok(R.voyageurs.length >= 30, `${R.voyageurs.length} voyageurs`);
  assert.ok(R.voyageurs.some((p) => p.assis) && R.voyageurs.some((p) => !p.assis), 'assis et debout');
  for (const p of R.voyageurs) assert.ok(Math.abs(p.x) < SX.RAME.HW && p.z > 0 && p.z < SX.RAME.L, 'dans la caisse');
});

test('rame MF67 : bas de caisse, bogies, face avant à deux vitres, phares ronds, feux arrière, girouettes', () => {
  const R = SX.quaiRame(false), L = SX.quaiRame(true);
  assert.strictEqual(count(R.dessous, 'bogie'), 8 * 6, 'deux bogies par voiture');
  assert.strictEqual(count(R.dessous, 'roue'), 16, 'deux essieux par bogie');
  assert.strictEqual(count(R.details, 'vitre-avant'), 4, 'deux vitres frontales à chaque bout');
  assert.ok(R.relief.some((m) => m.faces.some((f) => f.k === 'phare' && f.e)), 'phares allumés à l\'avant');
  assert.ok(R.relief.some((m) => m.faces.some((f) => f.k === 'feu-rouge' && f.e)), 'feux rouges allumés à l\'arrière');
  assert.strictEqual(R.girouettes.length, 4, 'une girouette latérale par voiture');
  assert.ok(count(R.details, 'girouette') >= 4 + 4);
  assert.ok(L.voyageurs.length === 0 && L.mobilier.length === 0, 'la rame du tunnel est simplifiée');
});

test('rame MF67 : girouettes sans logo ni marque (numéro de ligne et destination seulement)', () => {
  assert.match(SX.copy.quaiLigneNumero, /^\d+$/);
  for (const s of [SX.copy.quaiTerminus, SX.copy.quaiTerminusAutre]) assert.doesNotMatch(s, /RATP|^M$/);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'scenes', '00-quai.js'), 'utf8');
  assert.doesNotMatch(src, /RATP/);
});

test('rame MF67 : voyageurs flous derrière les vitres (formes semi-transparentes, sans visage)', () => {
  const fills = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fill' ? () => fills.push(o.fillStyle) : () => ({ width: 10, addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx: noop }, particles: { clear() {} }, fired: new Set(), still: true, assets: {} };
  quai().draw(g, 4, api);
  const alphas = fills.filter((c) => typeof c === 'string' && c.startsWith('rgba')).map((c) => +c.split(',')[3].replace(')', ''));
  assert.ok(alphas.filter((a) => a > 0 && a < 1).length >= 60, 'halos et formes translucides');
  for (const p of SX.quaiRame(false).voyageurs.slice(0, 5)) {
    const c = SX.quaiVoyageurFlou(p);
    assert.ok(c.peau && c.habit && c.cheveux, 'couleurs génériques tirées d\'une palette');
  }
});

test('quai : au plus 4 000 faces par image avec les deux rames détaillées', () => {
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (String(k).startsWith('create') ? () => ({ addColorStop: noop }) : noop)), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx: noop }, particles: { clear() {} }, fired: new Set(), still: true, assets: {} };
  let max = 0;
  for (let t = 0; t <= 6; t += 0.1) {
    SX.facesDrawn = 0; quai().draw(ctx, t, api);
    max = Math.max(max, SX.facesDrawn);
  }
  assert.ok(max <= 4000, `${max} faces`);
  assert.ok(max >= 1500, `la rame est détaillée (${max} faces)`);
});
