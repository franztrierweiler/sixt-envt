// Le film se dessine sans erreur, dure environ 30 s, et tous ses textes s'affichent avec la police.
const test = require('node:test');
const assert = require('node:assert');
globalThis.SX = {};
const noop = () => {};
const grad = { addColorStop: noop };
const ctx = new Proxy({}, {
  get: (o, k) => (k in o ? o[k] : (String(k).startsWith('create') ? () => grad : noop)),
  set: (o, k, v) => { o[k] = v; return true; },
});
for (const f of ['core', 'pixel', 'copy', 'audio', 'sprites', 'scenes']) require(`../src/${f}.js`);
const img = { width: 56, height: 60, naturalWidth: 112, naturalHeight: 120 };
const api = { assets: new Proxy({}, { get: () => img }), audio: { sfx: noop, play: noop, stop: noop }, particles: { burst: noop }, fired: new Set(), still: false };

test('chaque scène se dessine sans exception, du début à la fin', () => {
  const tl = SX.timeline(SX.scenes);
  for (let t = 0; t <= tl.total; t += 1 / 30) {
    const m = tl.at(t);
    assert.doesNotThrow(() => m.scene.draw(ctx, m.local, api), `${m.scene.id} à ${t.toFixed(2)} s`);
  }
});

test('le film dure environ 30 secondes', () => {
  const total = SX.timeline(SX.scenes).total;
  assert.ok(total >= 27 && total <= 34, `durée : ${total} s`);
});

test('chaque texte tient sur l\'écran et n\'utilise que des caractères de la police', () => {
  const all = [];
  const walk = (v) => { if (typeof v === 'string') all.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(SX.copy);
  for (const s of all) {
    assert.ok(SX.textWidth(s) <= SX.W, `trop long : ${s}`);
    for (const ch of s) assert.ok(SX.font[ch], `caractère absent de la police : « ${ch} » dans « ${s} »`);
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
