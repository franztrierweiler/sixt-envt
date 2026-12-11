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

test('ordre des plans', () => {
  assert.deepStrictEqual(SX.scenes.map((s) => s.id), ['quai', 'portes', 'toits', 'janson', 'courSup', 'rentree24', 'integrale32', 'speNuit', 'agro', 'matrice', 'rentree25', 'integrale52', 'carte', 'toulouse', 'envt', 'fin']);
});

test('le film dure entre 105 et 110 s', () => {
  const total = SX.timeline(SX.scenes).total;
  assert.ok(total >= 105 && total <= 110, `durée : ${total} s`);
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

test('plus de dessin 2D des personnages : tout passe par les modèles 3D', () => {
  const fs = require('node:fs'), path = require('node:path'), files = [];
  const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js')) files.push(p); } };
  walk(path.join(__dirname, '..', 'src'));
  for (const f of files) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /drawSixtine|drawCat\b|drawNash|drawBike|drawPerson|drawCow/, f);
  const fin = SX.scenes.find((sc) => sc.id === 'fin');
  assert.deepStrictEqual([fin.duration, fin.order], [4, 12]);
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

test('rentrée 2023 : Janson après l\'ouverture (18 s), arrivée par le métro Rue de la Pompe (ligne 9)', () => {
  assert.strictEqual(SX.scenes.find((s) => s.id === 'janson').order, 1);
  assert.strictEqual(SX.scenes.find((s) => s.id === 'janson').duration, 18);
  assert.strictEqual(SX.copy.rentrees[2023], 'Septembre 2023 : entrée en sup');
  assert.strictEqual(SX.copy.stationNom, 'Rue de la Pompe');
  assert.strictEqual(SX.copy.jansonFronton, 'LYCÉE JANSON');
  // elle sort de la bouche du RER (sous le sol), puis finit devant la porte centrale
  assert.ok(SX.jansonPose(0, true).y < -0.5);
  const end = SX.jansonPose(18, true);
  assert.ok(Math.abs(end.x) < 0.1 && end.y === 0 && end.z < 1.5);
});

test('rentrée 2023 : la caméra de drone reste à 7 m de hauteur au plus', () => {
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ width: 10, addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx() {} }, particles: { clear() {} }, fired: new Set(), still: true, assets: {} };
  for (let t = 0; t <= 18; t += 0.25) {
    const cam = SX.janson(g, t, api, { year: 2023, conf: 0.15, rer: true });
    assert.ok(cam.pos[1] <= 7, `t=${t} : ${cam.pos[1].toFixed(1)} m`);
  }
});

test('pluie : des gouttes en traits, calculées à partir du temps seul', () => {
  const draw = (t) => { const segs = []; const g = { save() {}, restore() {}, beginPath() {}, stroke() {}, moveTo(x, y) { segs.push([x, y]); }, lineTo() {}, set strokeStyle(v) {}, set lineWidth(v) {}, set globalAlpha(v) {} }; SX.rain(g, t, 80); return segs; };
  assert.strictEqual(draw(1.3).length, 80);
  assert.deepStrictEqual(draw(1.3), draw(1.3));
  assert.notDeepStrictEqual(draw(1.3), draw(1.4));
});

test('quai : première scène (6 s), freins du métro, titre en bas à gauche', () => {
  assert.strictEqual(SX.scenes[0].id, 'quai');
  assert.strictEqual(SX.scenes[0].duration, 6);
  assert.strictEqual(SX.copy.filmTitre, 'De Janson à Toulouse...');
  const texts = [], sfx = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fillText' ? (s, x, y) => texts.push([s, x, y]) : () => ({ width: 10, addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx: (n) => sfx.push(n) }, particles: { clear() {} }, fired: new Set(), still: false, assets: {} };
  for (let t = 0; t <= 5; t += 0.1) SX.scenes[0].draw(g, t, api);
  assert.ok(sfx.includes('freins'));
  assert.strictEqual(sfx.filter((n) => n === 'freins').length, 1);
  const title = texts.find(([s]) => s === SX.copy.filmTitre);
  assert.ok(title && title[1] < SX.W / 3 && title[2] > SX.H * 0.6, JSON.stringify(title));
});

test('sortie du métro, tôt le matin : le lampadaire près de la bouche est allumé (halo)', () => {
  let halos = 0;
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createRadialGradient' ? () => { halos++; return { addColorStop() {} }; } : () => ({ width: 10, addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx() {} }, particles: { clear() {} }, fired: new Set(), still: true, assets: {} };
  SX.janson(g, 1.0, api, { year: 2023, conf: 0.15, rer: true });
  assert.ok(halos >= 1);
});

test('sortie du métro typique : entrée Guimard (fonte verte, lanternes orangées, METROPOLITAIN)', () => {
  assert.strictEqual(SX.copy.metroEnseigne, 'METROPOLITAIN');
  const d = SX.jansonDecor();
  assert.ok(d.faces.filter((f) => f.c === '#3d5a45').length >= 40, 'balustrade et tiges en fonte verte');
  assert.ok(d.faces.some((f) => f.c === '#ff8a3c' && f.e), 'lanternes orangées allumées');
});

test('survol des toits (6 s) entre le quai et la sortie du métro', () => {
  assert.deepStrictEqual(SX.scenes.slice(0, 4).map((s) => [s.id, s.duration]), [['quai', 6], ['portes', 3], ['toits', 6], ['janson', 18]]);
});

test('quai : on ne voit que les phares, qui approchent sans sortir du tunnel', () => {
  let prev = -Infinity;
  for (let t = 0; t <= 6; t += 0.25) {
    const z = SX.quaiPhares(t);
    assert.ok(z < -40, `t=${t} : z=${z}`);
    assert.ok(z >= prev); prev = z;
  }
  assert.ok(SX.quaiPhares(5) - SX.quaiPhares(0) > 40, 'ils arrivent de loin');
});

test('portes : gros plan (3 s) après le quai, la porte s\'ouvre, voyageurs en silhouettes sombres', () => {
  assert.deepStrictEqual(SX.scenes.slice(0, 3).map((s) => [s.id, s.duration]), [['quai', 6], ['portes', 3], ['toits', 6]]);
  assert.strictEqual(SX.portesOuverture(0), 0);
  assert.ok(SX.portesOuverture(2.2) > 0.6);
  const sfx = [], api = { audio: { sfx: (n) => sfx.push(n) }, particles: { clear() {} }, fired: new Set(), still: false, assets: {} };
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ width: 10, addColorStop() {} })), set: (o, k, v2) => { o[k] = v2; return true; } });
  for (let t = 0; t <= 3; t += 0.1) SX.scenes[1].draw(g, t, api);
  assert.deepStrictEqual(sfx, ['portes']);
});

test('rentrée 2023 : Sixtine marche à allure naturelle (1,7 m/s au plus), pas accordés à la distance', () => {
  for (const rer of [true, false]) {
    for (let t = 0; t < 18; t += 0.05) {
      const a = SX.jansonPose(t, rer), b = SX.jansonPose(t + 0.05, rer);
      const v = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 0.05;
      assert.ok(v <= 1.7, `rer=${rer} t=${t.toFixed(2)} : ${v.toFixed(2)} m/s`);
      if (a.walk !== undefined && b.walk !== undefined) assert.ok((b.walk - a.walk) / 0.05 <= 6.5, `cadence à t=${t.toFixed(2)}`);
    }
  }
});

test('quai : ambiance — lueur des phares croissante, néon qui grésille, signal qui passe au vert', () => {
  let prev = -1, off = 0;
  for (let t = 0; t <= 6; t += 0.05) {
    const a = SX.quaiAmbiance(t);
    assert.ok(a.lueur >= prev && a.lueur >= 0 && a.lueur <= 1); prev = a.lueur;
    if (!a.neon) off++;
  }
  assert.ok(prev > 0.8, 'les phares éclairent fort à la fin');
  assert.ok(off > 0 && off < 40, `néon éteint ${off} fois sur 121`);
  assert.strictEqual(SX.quaiAmbiance(0).signal, 'rouge');
  assert.strictEqual(SX.quaiAmbiance(5).signal, 'vert');
});

test('quai : détails — carrelage biseauté, voyageurs en attente, panneau du prochain train', () => {
  const d = SX.quaiDecor();
  assert.ok(SX.quaiJoints(8).rangs.length >= 60, 'joints du carrelage (dessinés en 2D)');
  assert.ok(!d.faces.some((f) => f.c === '#121316'), 'plus de silhouettes 3D noires : les voyageurs sont dessinés en détail');
  const v = SX.quaiVoyageurs();
  assert.ok(v.length >= 7, `${v.length} voyageurs sur le quai`);
  assert.ok(new Set(v.map((p) => p.type)).size >= 5, 'tenues variées');
  assert.strictEqual(typeof SX.drawVoyageur, 'function');
  assert.strictEqual(SX.copy.quaiPanneau, 'Prochain train   1 min');
});

test('toits : mer de toits à perte de vue (≥ 7 plans), de plus en plus noyés dans la brume', () => {
  const L = SX.toitsCouches();
  assert.ok(L.length >= 7);
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const dist = (c) => { const a = hex(c), b = hex(SX.TOITS_BRUME); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
  for (let k = 1; k < L.length; k++) assert.ok(dist(L[k - 1].zinc) < dist(L[k].zinc), `plan ${k} : plus proche donc moins voilé`);
});

test('toits : la tour Eiffel scintille dans le brouillard', () => {
  const a = SX.eiffelScintille(1.0), b = SX.eiffelScintille(1.1);
  assert.ok(a.length >= 3);
  assert.notDeepStrictEqual(a, b);
  assert.deepStrictEqual(a, SX.eiffelScintille(1.0));
});

test('portes : au moins 10 voyageurs en 2D, variés (costume, jeunes, une personne âgée…), sombres', () => {
  const v = SX.portesVoyageurs();
  assert.ok(v.length >= 10, `${v.length} voyageurs`);
  const types = new Set(v.map((p) => p.type));
  for (const k of ['costume', 'jeune', 'agee']) assert.ok(types.has(k), k);
  assert.ok(types.size >= 6, `${types.size} types`);
  const lum = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) + ((n >> 8) & 255) + (n & 255)) / 3; };
  for (const p of v) for (const c of Object.values(p.colors)) assert.ok(lum(c) < 90, `${p.type} : ${c} trop clair`);
});

test('portes : détails de la rame (joints noirs, bouton vert, autocollant du lapin, vitres ouvertes sur l\'intérieur)', () => {
  const d = SX.portesDetails(0.5);
  const has = (c, n = 1) => d.faces.filter((f) => f.c === c).length >= n;
  assert.ok(has('#101010', 2), 'joints en caoutchouc des vantaux');
  assert.ok(d.faces.some((f) => f.c === '#3ecf5a' && f.e), 'bouton d\'ouverture allumé');
  assert.ok(has('#e86a9a', 2), 'lapin des autocollants');
  assert.ok(!d.faces.some((f) => f.c === '#2a3236'), 'plus de vitres opaques : on voit les voyageurs');
});

test('toits : immeubles de 5 étages au plus, de largeurs variées, posés sur la rue', () => {
  for (const L of SX.toitsCouches()) {
    const row = SX.toitsRangee(L, 37);
    assert.ok(row.length >= 3);
    for (const b of row) {
      assert.ok(b.floors >= 3 && b.floors <= 5, `${b.floors} étages`);
      assert.ok(b.ground - b.top <= (4 + 5 * 3.4) * L.s + 1e-6, 'pas plus haut que rez-de-chaussée + 5 étages');
    }
    const w = row.map((b) => b.w);
    assert.ok(Math.max(...w) / Math.min(...w) >= 1.8, 'largeurs variées');
  }
});

test('toits : formes variées (mansarde, brisé, dôme, attique, pavillon), surtout des mansardes', () => {
  const all = SX.toitsCouches().flatMap((L) => SX.toitsRangee(L, 37).concat(SX.toitsRangee(L, 400)));
  const n = (k) => all.filter((b) => b.toit === k).length;
  for (const k of ['mansarde', 'brise', 'dome', 'attique', 'pavillon']) assert.ok(n(k) >= 1, k);
  assert.ok(n('mansarde') > all.length / 3, 'la mansarde reste la plus courante');
});

test('toits : cheminées discrètes (une souche pour deux immeubles environ)', () => {
  const all = SX.toitsCouches().flatMap((L) => SX.toitsRangee(L, 37));
  const n = all.reduce((a, b) => a + b.cheminees, 0) / all.length;
  assert.ok(n >= 0.3 && n <= 0.7, `${n.toFixed(2)} souche par immeuble`);
});

test('tour Eiffel : profil fidèle (base, 1er, 2e, 3e étages) et phare qui tourne', () => {
  const p = SX.eiffelProfil;
  assert.ok(Math.abs(p(0) - 0.19) < 0.01, 'base : 125 m sur 330');
  assert.ok(p(0.17) > 0.09 && p(0.17) < 0.12, '1er étage : environ 70 m');
  assert.ok(p(0.35) > 0.045 && p(0.35) < 0.07, '2e étage : environ 40 m');
  assert.ok(p(0.84) < 0.02, '3e étage');
  for (let u = 0; u < 0.98; u += 0.02) assert.ok(p(u + 0.02) <= p(u) + 1e-9, `profil décroissant à u=${u.toFixed(2)}`);
  assert.notStrictEqual(SX.eiffelPhare(1), SX.eiffelPhare(1.5));
});

test('écran de lancement : le film et le son partent ensemble au clic sur « Démarrer le film »', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
  assert.strictEqual(SX.autoStart, false);
  assert.strictEqual(SX.copy.lancer, 'Démarrer le film');
  assert.doesNotMatch(src.slice(src.indexOf('function drawLaunch'), src.indexOf('function launch')), /copy\.(titre|sousTitre)/, 'juste le bouton');
  const B = SX.LAUNCH_BTN;
  assert.ok(Math.abs(B.x + B.w / 2 - SX.W / 2) <= 1 && B.y + B.h < SX.H && B.w >= SX.textWidth(SX.copy.lancer) + 24, JSON.stringify(B));
  assert.match(src, /function drawLaunch/);
  assert.match(src, /st\.mode === 'wait'/);
  assert.ok(src.includes('SX.copy.son'), 'bandeau de secours si le son reste bloqué');
});

test('matrice : chats DJ (4 s) avant la rentrée 2025, contre-plongée, phrase en haut', () => {
  const m = SX.scenes.find((s) => s.id === 'matrice');
  assert.strictEqual(m.duration, 4);
  assert.ok(m.order > 6 && m.order < 7);
  assert.strictEqual(SX.copy.matrice, 'Faisons entrer Sixtine dans la matrice de la 5/2');
  assert.ok(SX.M.djCat('argent').faces.length <= 500);
  assert.ok(SX.M.djCat('or').faces.length <= 500);
  assert.ok(SX.M.mixer().faces.length <= 200);
  const texts = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fillText' ? (s, x, y) => texts.push([s, y]) : () => ({ width: 10, addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  m.draw(g, 3, { audio: { sfx() {} }, particles: { clear() {} }, fired: new Set(), still: true, assets: {} });
  const t = texts.find(([s]) => s === SX.copy.matrice);
  assert.ok(t && t[1] < SX.H / 3, 'phrase en haut');
});

test('rentrées 2024 et 2025 : de plus en plus de chats, pancartes, batterie, riff de guitare', () => {
  const r24 = SX.scenes.find((s) => s.id === 'rentree24'), r25 = SX.scenes.find((s) => s.id === 'rentree25');
  assert.deepStrictEqual([r24.duration, r24.order, r25.duration, r25.order], [7, 3, 7, 7]);
  const c24 = SX.rentreeChats(2024), c25 = SX.rentreeChats(2025);
  assert.strictEqual(c24.length, 10);
  assert.strictEqual(c24.filter((c) => c.pose === 'paws').length, 3);
  assert.ok(c24.some((c) => c.role === 'batterie'));
  assert.strictEqual(c25.length, 25);
  assert.ok(c25.some((c) => c.role === 'guitare'));
  assert.deepStrictEqual(SX.copy.pancartes, ['Allez Sixtine !', 'Go véto !', 'Miaou !']);
  assert.strictEqual(SX.copy.bete, 'Mode bête à concours : activé');
  const sfx = [], api = { audio: { sfx: (n) => sfx.push(n) }, particles: { clear() {}, burst() {} }, fired: new Set(), still: false, assets: {} };
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ width: 10, addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  for (let t = 0; t < 7; t += 0.1) r25.draw(g, t, api);
  assert.strictEqual(sfx.filter((n) => n === 'riff').length, 1);
});

test('intégrales du 3/2 et du 5/2 (4 s), concours 3/2 (6 s) ; le 5 est au tableau à 3,5 s', () => {
  const sc = (id) => SX.scenes.find((s) => s.id === id);
  assert.deepStrictEqual([sc('integrale32').duration, sc('integrale52').duration, sc('agro').duration], [4, 4, 6]);
  assert.deepStrictEqual([sc('integrale32').order, sc('integrale52').order, sc('agro').order], [4, 8, 6]);
  const texts = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fillText' ? (s) => texts.push(String(s)) : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} };
  sc('integrale52').draw(g, 3.5, api);
  assert.ok(texts.includes('5'), texts.join('|'));
});

test('carte de France (10 s) : contour fin, quatre coches vertes à 5 s, « Vive le cassoulet ! » à 8 s', () => {
  const carte = SX.scenes.find((s) => s.id === 'carte');
  assert.deepStrictEqual([carte.duration, carte.order], [10, 9]);
  const tls = SX.lonlat(1.44, 43.6), paris = SX.lonlat(2.43, 48.8);
  assert.ok(tls[0] < paris[0] && tls[2] > paris[2], 'Toulouse au sud-ouest de Maisons-Alfort');
  assert.ok(SX.FRANCE.length >= 60);
  const spyCtx = () => {
    const o = { texts: [], strokes: [], fillStyle: '#000', strokeStyle: '#000' };
    return new Proxy(o, { get: (t, k) => (k in t ? t[k] : k === 'fillText' ? (s) => t.texts.push(String(s)) : k === 'stroke' ? () => t.strokes.push(t.strokeStyle) : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
  };
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} };
  const g5 = spyCtx(); carte.draw(g5, 5, api);
  assert.strictEqual(g5.strokes.filter((c) => c === '#3ecf5a').length, 4);
  const g8 = spyCtx(); carte.draw(g8, 8, api);
  assert.ok(g8.texts.includes('Vive le cassoulet !'));
});

test('Bienvenue à Toulouse (7 s)', () => {
  const sc = SX.scenes.find((s) => s.id === 'toulouse');
  assert.deepStrictEqual([sc.duration, sc.order], [7, 10]);
  assert.strictEqual(SX.copy.bienvenue, 'Bienvenue à Toulouse !');
});

test('plan ENVT (9 s) et logo pixel (lignes de même longueur, au plus 48 × 24)', () => {
  const sc = SX.scenes.find((s) => s.id === 'envt');
  assert.deepStrictEqual([sc.duration, sc.order], [9, 11]);
  const L = SX.LOGO_ENVT.map;
  assert.ok(L.length <= 24 && L[0].length <= 48);
  assert.ok(L.every((r) => r.length === L[0].length));
  assert.ok(L.join('').split('').every((c) => c === '.' || c in SX.LOGO_ENVT.pal));
});

test('écran de fin figé : pas de flot de cœurs ni de confettis répétés à la même image', () => {
  let bursts = 0;
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() { bursts++; } }, fired: new Set(), still: false, assets: {} };
  const fin = SX.scenes.find((s) => s.id === 'fin'), envt = SX.scenes.find((s) => s.id === 'envt');
  for (let i = 0; i < 30; i++) fin.draw(ctx, 4, api);
  assert.strictEqual(bursts, 0, 'à la fin du film (local = durée), plus de cœurs');
  for (let i = 0; i < 30; i++) fin.draw(ctx, 2, api);
  assert.ok(bursts <= 1, `cœurs à la même image : ${bursts}`);
  bursts = 0;
  for (let i = 0; i < 30; i++) envt.draw(ctx, 7, api);
  assert.ok(bursts <= 1, `confettis à la même image : ${bursts}`);
});

test('bouton REJOUER hors du texte de fin ; son débloqué seulement quand le contexte tourne', () => {
  const b = SX.REPLAY_BTN;
  assert.ok(b.y >= 136 && b.x >= 225, 'sous « Bravo Sixtine ! » et à droite de « Future docteure vétérinaire »');
  assert.strictEqual(SX.audioRunning({ ctx: null }), false);
  assert.strictEqual(SX.audioRunning({ ctx: { state: 'suspended' } }), false);
  assert.strictEqual(SX.audioRunning({ ctx: { state: 'running' } }), true);
  const main = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
  assert.match(main, /document\.addEventListener\('pointerdown'/, 'tout toucher sur la page débloque le son');
});

test('JANSON DE SAILLY est écrit au-dessus de la porte du lycée', () => {
  const texts = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fillText' ? (s) => texts.push(String(s)) : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} };
  SX.scenes.find((s) => s.id === 'janson').draw(g, 16.5, api);
  assert.ok(texts.includes('JANSON DE SAILLY'), texts.join('|'));
});

test('toits en 3D : survol d\'îlots haussmanniens détaillés (zinc, lucarnes, mitrons, fenêtres allumées)', () => {
  const kinds = new Set(), colors = new Set();
  for (let s = 0; s < 40; s++) { const b = SX.M.toitParisien(10 + (s % 5) * 2, 12, { seed: s, lit: 0.3 }); kinds.add(b.kind); b.mesh.faces.forEach((f) => colors.add(f.c)); assert.ok(b.mesh.faces.length <= 90, `${b.kind} : ${b.mesh.faces.length} faces`); }
  for (const k of ['mansarde', 'pavillon', 'attique', 'dome']) assert.ok(kinds.has(k), k);
  for (const c of ['#7f8b98', '#c8673d', '#ffcf7a']) assert.ok(colors.has(c), `couleur ${c} (zinc, mitron, fenêtre allumée)`);
  const toits = SX.scenes.find((sc) => sc.id === 'toits');
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} };
  SX.facesDrawn = 0; toits.draw(g, 1.5, api);
  assert.ok(SX.facesDrawn >= 600, `faces 3D dessinées : ${SX.facesDrawn}`);
});

test('quai : station plus sombre, carrelage biseauté en quinconce sur la voûte et les piédroits', () => {
  for (const t of [0, 3, 5.9]) assert.ok(SX.quaiLumiere(t) >= 0.22 && SX.quaiLumiere(t) <= 0.34, `ambiance ${SX.quaiLumiere(t)} à ${t} s`); // pénombre, mais lisible
  const J = SX.quaiJoints(8);
  assert.ok(J.rangs.length >= 80, `joints horizontaux : ${J.rangs.length}`);
  assert.ok(J.verticaux.length >= 500, `joints verticaux : ${J.verticaux.length}`);
  const zs = (y) => J.verticaux.filter((s) => Math.abs(s[0][1] - y) < 1e-6 && s[0][0] > 0).map((s) => s[0][2]).sort((a, b) => a - b);
  const r0 = zs(J.verticaux.find((s) => s[0][0] > 0)[0][1]), r1 = zs(J.verticaux.find((s) => s[0][0] > 0)[0][1] + 0.15);
  assert.ok(Math.abs(Math.abs(r0[0] - r1[0]) - 0.15) < 1e-6, 'rangs décalés d\'un demi-carreau');
});

test('pas de légendes descriptives sur la sup et la spé', () => {
  const fs = require('node:fs'), path = require('node:path');
  for (const f of ['02-cour-sup.js', '05-spe-nuit.js']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'src', 'scenes', f), 'utf8'), /SX\.caption\(/, f);
  assert.strictEqual(SX.copy.courSup, undefined); assert.strictEqual(SX.copy.speNuit, undefined);
});

test('toits : la caméra tourne pendant le travelling (panoramique d\'au moins 30°)', () => {
  const yaws = [0, 1, 2, 3, 4, 5].map((t) => SX.toitsCamera(t).yaw);
  assert.ok(Math.max(...yaws) - Math.min(...yaws) >= 0.52, yaws.join(' '));
  for (let k = 1; k < yaws.length; k++) assert.ok(Math.abs(yaws[k] - yaws[k - 1]) < 0.3, 'rotation continue');
});

test('toits : façades détaillées de près (encadrements, croisées, garde-corps, bandeaux, devantures), moins au loin', () => {
  const near = SX.toitsDetails(30), far = SX.toitsDetails(120);
  for (const k of ['encadrement', 'croisee', 'garde-corps', 'bandeau', 'devanture', 'volets']) assert.ok(near.includes(k), k);
  assert.ok(far.length < near.length);
});

test('quai : panneau d\'information détaillé (deux prochains trains, direction, heure, matrice de points)', () => {
  const p = SX.quaiInfo(1.5);
  assert.strictEqual(p.trains.length, 2);
  assert.ok(p.trains[0].min < p.trains[1].min);
  assert.ok(p.direction.length > 5 && /^\d\d:\d\d$/.test(p.heure), JSON.stringify(p));
  assert.strictEqual(SX.quaiInfo(5.5).trains[0].min, 0, 'le train arrive : 0 min, à quai');
});

test('chats DJ mieux dessinés : visière bordée, LED, col et revers, ceinture, gants, queue', () => {
  for (const h of ['argent', 'or']) {
    const m = SX.M.djCat(h), cs = new Set(m.faces.map((f) => f.c));
    assert.ok(m.faces.length <= 500, `${h} : ${m.faces.length} faces`);
    assert.ok(m.faces.some((f) => f.e), `${h} : LED lumineuses`);
    for (const c of ['#e89aa8', '#2a2a30', '#8a7040']) assert.ok(cs.has(c), `${h} : ${c} (oreille, revers, boucle)`);
  }
});

test('quai : station Rue de la Pompe, panneau de la ligne 9 (terminus Pont de Sèvres ou Mairie de Montreuil)', () => {
  assert.strictEqual(SX.copy.stationNom, 'Rue de la Pompe');
  const I = SX.quaiInfo(1);
  assert.strictEqual(I.ligne, '9');
  assert.ok(['Pont de Sèvres', 'Mairie de Montreuil'].includes(SX.copy.quaiTerminus));
  assert.ok(I.direction.includes(SX.copy.quaiTerminus.split(' ').pop()));
});

test('sortie du métro détaillée : tiges lisses, enseigne émaillée, escalier à nez de marche, plaque de la station, plan du quartier', () => {
  const E = SX.metroEntree();
  assert.ok(E.tige.length >= 30, `segments de tige : ${E.tige.length}`);
  for (let k = 1; k < E.tige.length; k++) { const [a, b] = [E.tige[k - 1], E.tige[k]]; assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1]) <= 0.15, 'tige lisse'); }
  const cs = new Set(SX.jansonDecor().faces.map((f) => f.c));
  for (const c of ['#e9dcae', '#c9c4b8', '#22408f', '#f1ede0']) assert.ok(cs.has(c), `couleur ${c} (enseigne, nez de marche, plaque, plan)`);
  assert.strictEqual(SX.copy.stationNom, 'Rue de la Pompe');
});
