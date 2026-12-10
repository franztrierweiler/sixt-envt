// Le film se dessine sans erreur, respecte sa durée et son budget de faces, et ses textes tiennent à l'écran.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
const noop = () => {};
const grad = { addColorStop: noop };
const ctx = new Proxy({}, {
  get: (o, k) => (k in o ? o[k] : (String(k).startsWith('create') ? () => grad : noop)),
  set: (o, k, v) => { o[k] = v; return true; },
});
require('../tools/load.js')();
const img = { width: 56, height: 60, naturalWidth: 112, naturalHeight: 120 };
const api = { assets: new Proxy({}, { get: () => img }), audio: { sfx: noop, play: noop, stop: noop }, particles: { burst: noop }, fired: new Set(), still: false };

test('chaque scène se dessine sans exception, du début à la fin', () => {
  const tl = SX.timeline(SX.scenes);
  for (let t = 0; t <= tl.total; t += 1 / 30) {
    const m = tl.at(t);
    assert.doesNotThrow(() => m.scene.draw(ctx, m.local, api), `${m.scene.id} à ${t.toFixed(2)} s`);
  }
});

test('ordre des plans pendant la transition, Janson refait en 3D sur 7 s', () => {
  assert.deepStrictEqual(SX.scenes.map((s) => s.id), ['janson', 'integrale', 'travail', 'agro', 'carte', 'velo', 'envt', 'fin']);
  assert.strictEqual(SX.scenes.find((s) => s.id === 'janson').duration, 7);
});

test('le film dure entre 27 et 83 s pendant la transition vers 80 s', () => {
  const total = SX.timeline(SX.scenes).total;
  assert.ok(total >= 27 && total <= 83, `durée : ${total} s`);
});

test('chaque texte tient sur l\'écran', () => {
  const all = [];
  const walk = (v) => { if (typeof v === 'string') all.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(SX.copy);
  for (const s of all) assert.ok(SX.textWidth(s) <= SX.W, `trop long : ${s}`);
});

test('une image qui ne se charge pas n\'empêche aucune scène de se dessiner', () => {
  const broken = { naturalWidth: 0, naturalHeight: 0, width: 0, height: 0 };
  const api2 = Object.assign({}, api, { assets: new Proxy({}, { get: () => broken }), fired: new Set() });
  const tl = SX.timeline(SX.scenes);
  for (let t = 0; t <= tl.total; t += 0.25) {
    const m = tl.at(t);
    assert.doesNotThrow(() => m.scene.draw(ctx, m.local, api2), `${m.scene.id} à ${t.toFixed(2)} s`);
  }
});

test('les sprites se dessinent, y compris agrandis', () => {
  let n = 0;
  const counter = new Proxy({}, { get: (o, k) => (k === 'fillRect' ? () => { n++; } : noop), set: () => true });
  SX.drawSixtine(counter, 50, 100, { scale: 2 });
  SX.drawCat(counter, 'bridget', 10, 50, 0, { scale: 2 });
  SX.drawNash(counter, 10, 50, 0);
  assert.ok(n > 300, `pixels posés : ${n}`);
});

test('budget : au plus 2 500 faces dessinées par image, sur tout le film', () => {
  const tl = SX.timeline(SX.scenes);
  for (let t = 0; t <= tl.total; t += 0.1) {
    const m = tl.at(t);
    SX.facesDrawn = 0;
    m.scene.draw(ctx, m.local, api);
    assert.ok(SX.facesDrawn <= 2500, `${m.scene.id} à ${t.toFixed(1)} s : ${SX.facesDrawn} faces`);
  }
});

test('rentrée 2023 : Janson ouvre le film (7 s), décor de 1 400 faces au plus', () => {
  assert.strictEqual(SX.scenes[0].id, 'janson');
  assert.strictEqual(SX.scenes[0].duration, 7);
  assert.ok(SX.jansonDecor().faces.length <= 1400, `${SX.jansonDecor().faces.length} faces`);
  assert.strictEqual(SX.copy.rentrees[2023], 'Septembre 2023 : entrée en sup');
});
