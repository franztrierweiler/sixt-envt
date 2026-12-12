// Écran de lancement : phrase et invite en HTML (#affiche) sur fond noir ; main.js est exécuté sur un DOM simulé.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SX = require('../tools/load.js')();
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const affHtml = html.slice(html.indexOf('<div id="affiche"'), html.indexOf('</div>', html.indexOf('<div id="affiche"')));

// Canevas qui enregistre les appels de dessin (un seul objet dégradé partagé, pour comparer deux enregistrements).
const GRAD = { width: 10, addColorStop() {} };
function recorder() {
  const calls = [], obj = GRAD;
  const g = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : (...a) => { calls.push([k, o.fillStyle, ...a]); return obj; }),
    set: (o, k, v) => { o[k] = v; return true; },
  });
  return { g, calls };
}

test('lancement : écran sobre (une phrase, une invite), textes tirés de copy.js', () => {
  const keys = [...affHtml.matchAll(/data-copy="(\w+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(keys, ['accroche', 'lancer']);
  assert.strictEqual(SX.copy.accroche, 'Un film 100\u00a0% JavaScript\u00a0!');
  assert.strictEqual(SX.copy.lancer, 'Appuyer pour commencer');
  assert.match(affHtml, /<button id="lancer" type="button" data-copy="lancer">/, 'vrai bouton, accessible au clavier');
  for (const re of [/#lancer:focus-visible\{outline:/, /prefers-reduced-motion/, /#affiche\.parti\{opacity:0\}/]) assert.match(html, re);
  assert.doesNotMatch(affHtml, /<img|<svg|url\(/, 'ni image ni icône');
  assert.ok(!html.includes('src/lancement.js'), 'plus de fond animé');
});

// DOM simulé minimal pour exécuter main.js.
function fakeDom() {
  const listeners = {}, on = (store) => (ev, fn) => { (store[ev] = store[ev] || []).push(fn); };
  const el = (extra = {}) => Object.assign({ style: {}, hidden: false, dataset: {}, textContent: '', listeners: {}, classList: { set: new Set(), add(c) { this.set.add(c); }, contains(c) { return this.set.has(c); } } }, extra);
  const copyEls = [...affHtml.matchAll(/data-copy="(\w+)"/g)].map((m) => el({ dataset: { copy: m[1] } }));
  const affiche = el({ hidden: true, querySelectorAll: () => copyEls });
  const lancer = el({ focused: false, focus() { this.focused = true; } });
  lancer.addEventListener = on(lancer.listeners);
  const canvas = el({ width: 960, height: 540, getContext: () => recorder().g, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) });
  const byId = { c: canvas, hint: el(), affiche, lancer };
  const fire = (ev, e = {}) => { for (const fn of listeners[ev] || []) fn(Object.assign({ preventDefault() {}, clientX: 10, clientY: 10 }, e)); };
  globalThis.document = { getElementById: (id) => byId[id], addEventListener: on(listeners), hidden: false, title: '' };
  globalThis.window = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {} };
  globalThis.location = { search: '' };
  globalThis.requestAnimationFrame = () => 0;
  globalThis.Image = class { set src(v) { this._src = v; setImmediate(() => this.onload()); } };
  return { affiche, lancer, copyEls, fire };
}

function runMain() {
  const dom = fakeDom(), unlocks = [];
  const RealAudio = SX.Audio;
  SX.Audio = class { constructor() { this.ctx = null; } unlock() { unlocks.push(1); } play() {} stop() {} sfx() {} suspend() {} resume() {} };
  const file = path.join(ROOT, 'src', 'main.js');
  delete require.cache[file];
  require(file);
  SX.Audio = RealAudio;
  return Object.assign(dom, { unlocks, ready: () => new Promise((r) => setImmediate(r)) }); // après les onload des images (file FIFO)
}

test('lancement : main.js montre l\'affiche, la cale sur le canevas 16:9 et la remplit avec copy.js', async () => {
  const d = runMain();
  assert.strictEqual(d.affiche.style.width, '1280px');
  assert.strictEqual(d.affiche.style.height, '720px');
  assert.strictEqual(d.affiche.style.fontSize, '12.8px', '1em = 1 % de la largeur');
  for (const e of d.copyEls) assert.strictEqual(e.textContent, SX.copy[e.dataset.copy]);
  assert.strictEqual(d.affiche.hidden, true, 'cachée pendant le chargement des images');
  await d.ready();
  assert.strictEqual(d.affiche.hidden, false);
  assert.ok(d.lancer.focused, 'bouton prêt pour Entrée ou Espace');
});

test('lancement : une touche de modification ne lance pas le film ; Entrée le lance et débloque le son', async () => {
  const d = runMain(); await d.ready();
  d.fire('keydown', { key: 'Shift' });
  assert.ok(!d.affiche.classList.contains('parti'));
  assert.strictEqual(d.unlocks.length, 0);
  d.fire('keydown', { key: 'Enter' });
  assert.ok(d.affiche.classList.contains('parti'), 'fondu de sortie de l\'affiche');
  assert.strictEqual(d.unlocks.length, 1, 'image et son partent ensemble');
});

test('lancement : un toucher n\'importe où, ou un clic sur le bouton, lance le film', async () => {
  let d = runMain(); await d.ready();
  d.fire('pointerdown');
  assert.ok(d.affiche.classList.contains('parti'));
  assert.strictEqual(d.unlocks.length, 1);
  d = runMain(); await d.ready();
  for (const fn of d.lancer.listeners.click) fn();
  assert.ok(d.affiche.classList.contains('parti'), 'clic sans pointeur (lecteur d\'écran)');
});
