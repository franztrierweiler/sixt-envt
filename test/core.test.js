// Mise à l'échelle de l'écran, pas de temps, remise à zéro d'une lecture, images publiées.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
globalThis.SX = {};
require('../src/core.js');

test('fit : téléphone en portrait, scène entière et canevas plafonné', () => {
  const f = SX.fit(390, 844, 3);
  assert.ok(f.cw <= 1920 && f.ch <= 1080, `canevas ${f.cw}×${f.ch}`);
  assert.ok(f.cssW <= 390);
  assert.strictEqual(f.cssH, f.cssW * 9 / 16);
});

test('fit : grand écran 1920×1080 à densité 2, canevas plafonné à 1920×1080', () => {
  const f = SX.fit(1920, 1080, 2);
  assert.strictEqual(f.cw, 1920);
  assert.strictEqual(f.ch, 1080);
});

test('fit : une rotation ne dépend que des nouvelles dimensions', () => {
  SX.fit(800, 600, 1);
  const a = SX.fit(600, 800, 1), b = SX.fit(600, 800, 1);
  assert.deepStrictEqual(a, b);
  assert.ok(a.cssW <= 600);
});

test('clampDt : un onglet rouvert ne saute pas de plusieurs secondes', () => {
  assert.strictEqual(SX.clampDt(5), 0.1);
});

test('resetRun : REJOUER rejoue les bruitages et vide les particules', () => {
  let cleared = 0;
  const api = { fired: new Set(['stamp', 'pin']), particles: { clear: () => { cleared++; } } };
  SX.resetRun(api);
  assert.strictEqual(api.fired.size, 0);
  assert.strictEqual(cleared, 1);
});

test('sceneStart : début d\'un plan nommé (?scene=), 0 si le nom est inconnu', () => {
  const scenes = [{ id: 'a', duration: 6 }, { id: 'b', duration: 7 }, { id: 'c', duration: 9 }];
  assert.strictEqual(SX.sceneStart(scenes, 'c'), 13);
  assert.strictEqual(SX.sceneStart(scenes, 'zzz'), 0);
});

test('photos : pixelisations PNG d\'au plus 64 px de large, plus aucun JPEG', () => {
  const fs = require('node:fs'), path = require('node:path'), dir = path.join(__dirname, '..', 'assets');
  for (const k of ['portrait', 'oraux', 'tp', 'nash']) {
    const buf = fs.readFileSync(path.join(dir, k + '.png'));
    assert.ok(buf.readUInt32BE(16) <= 64, `${k} : ${buf.readUInt32BE(16)} px`);
  }
  assert.deepStrictEqual(fs.readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f)), []);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8'), /'\.png'/);
});

test('SX.photo dessine en pixels francs puis rétablit le lissage', () => {
  require('../tools/load.js')();
  const log = [];
  const g = { set imageSmoothingEnabled(v) { log.push(v); }, get imageSmoothingEnabled() { return log.length ? log[log.length - 1] : true; }, fillRect() {}, drawImage() { log.push('draw'); } };
  SX.photo(g, { naturalWidth: 48, naturalHeight: 60 }, 0, 0, { w: 48 });
  assert.deepStrictEqual(log, [false, 'draw', true]);
});
