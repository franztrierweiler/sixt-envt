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
  assert.deepStrictEqual(SX.scenes.map((s) => s.id), ['quai', 'portes', 'toits', 'janson', 'courSup', 'chambreSup', 'rentree24', 'integrale32', 'speNuit', 'chambre', 'agro', 'matrice', 'rentree25', 'integrale52', 'chambre52', 'veto', 'carte', 'blagnac', 'a350', 'toulouse', 'envt']);
});

test('le film dure entre 185 et 225 s', () => {
  const total = SX.timeline(SX.scenes).total;
  assert.ok(total >= 185 && total <= 225, `durée : ${total} s`); // 3 min 41 s environ
});

test('chaque texte tient sur l\'écran', () => {
  const all = [];
  const walk = (v) => { if (typeof v === 'string') all.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(SX.copy);
  const bulles = new Set([SX.copy.planB, SX.copy.missionImpossible, SX.copy.perseverance, SX.copy.amisReves, SX.copy.cousinVictor]); // répliques longues, réparties sur plusieurs lignes dans leur bulle
  for (const s of all) {
    if (bulles.has(s)) for (const l of SX.bulleLignes(s, 120)) assert.ok(SX.textWidth(l) <= SX.W, `ligne trop longue : ${l}`);
    else assert.ok(SX.textWidth(s) <= SX.W, `trop long : ${s}`);
  }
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
  assert.ok(!SX.scenes.some((sc) => sc.id === 'fin'), 'plus de plan de fin : le film finit sur la photo de famille');
});

test('budget : au plus 4 000 faces dessinées par image, sur tout le film', () => {
  const tl = SX.timeline(SX.scenes);
  for (let t = 0; t <= tl.total; t += 0.1) {
    const m = tl.at(t);
    SX.facesDrawn = 0;
    m.scene.draw(ctx, m.local, api);
    assert.ok(SX.facesDrawn <= 4000, `${m.scene.id} à ${t.toFixed(1)} s : ${SX.facesDrawn} faces`);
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
  assert.strictEqual(sfx.filter((n) => n === 'freins').length, 2, 'la rame de l\'autre sens, puis la nôtre');
  const title = texts.find(([s]) => s === SX.copy.filmTitre);
  assert.ok(title && title[1] < SX.W / 3 && title[2] > SX.H * 0.6, JSON.stringify(title));
  assert.strictEqual(SX.copy.production, 'Une production IA de Franz');
  const prod = texts.find(([s]) => s === SX.copy.production);
  assert.ok(prod && prod[2] > title[2], 'en petit, sous le titre');
});

test('quai : au tout début, une rame arrive dans l\'autre sens (vers le tunnel) et s\'arrête', () => {
  const z = SX.quaiAutreRame;
  assert.ok(z(0) > 20, 'elle vient de derrière la caméra');
  assert.ok(z(1) < z(0.5) && z(2) < z(1), 'vers le tunnel');
  assert.strictEqual(z(2.6), z(5));
});

test('portes : Sixtine apparaît dans l\'ouverture, devant les voyageurs', () => {
  const S = SX.PORTES_SIXTINE;
  assert.ok(SX.portesVoyageurs().every((p) => p.z < S[2]), 'devant eux');
  assert.ok(Math.abs(S[0]) < 0.4, 'dans l\'ouverture de la porte');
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

test('survol des toits (10 s) entre le quai et la sortie du métro', () => {
  assert.deepStrictEqual(SX.scenes.slice(0, 4).map((s) => [s.id, s.duration]), [['quai', 6], ['portes', 3], ['toits', 10], ['janson', 18]]);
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
  assert.deepStrictEqual(SX.scenes.slice(0, 3).map((s) => [s.id, s.duration]), [['quai', 6], ['portes', 3], ['toits', 10]]);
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

test('toits : tout en 3D (plus de plans 2D), survol lent, brume légère, pluie fine', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'scenes', '00b-toits.js'), 'utf8');
  assert.doesNotMatch(src, /toitsCouches|function couche|function eiffel\(/);
  assert.match(src, /SX\.rain\(g, t, (\d+)[,)]/); assert.ok(Number(src.match(/SX\.rain\(g, t, (\d+)[,)]/)[1]) <= 60);
  assert.match(src, /SX\.eiffelTour\(/, 'la tour vient de eiffel.js');
  const v = Math.abs(SX.toitsCamera(1).cz - SX.toitsCamera(0).cz);
  assert.ok(v <= 3, `vitesse du drone : ${v} m/s`);
});

test('écran de lancement : le film et le son partent ensemble au clic sur « Appuyer pour commencer »', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
  assert.strictEqual(SX.autoStart, false);
  assert.strictEqual(SX.copy.lancer, 'Appuyer pour commencer');
  assert.doesNotMatch(src.slice(src.indexOf('function drawLaunch'), src.indexOf('function launch')), /copy\.(titre|sousTitre)/, 'juste le bouton');
  assert.match(src, /function drawLaunch/);
  assert.match(src, /st\.mode === 'wait'/);
  assert.ok(src.includes('SX.copy.son'), 'bandeau de secours si le son reste bloqué');
});

test('matrice : chats DJ (10 s) avant la rentrée 2025, contre-plongée, phrase en haut', () => {
  const m = SX.scenes.find((s) => s.id === 'matrice');
  assert.strictEqual(m.duration, 10);
  assert.ok(m.order > 6 && m.order < 7);
  assert.strictEqual(SX.copy.matrice, 'Faisons entrer Sixtine dans la matrice de la 5/2');
  assert.ok(SX.M.djCat('argent').faces.length <= 1700);
  assert.ok(SX.M.djCat('or').faces.length <= 1700);
  assert.ok(SX.M.mixer().faces.length <= 200);
  const texts = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fillText' ? (s, x, y) => texts.push([s, y]) : () => ({ width: 10, addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  m.draw(g, 5, { audio: { sfx() {} }, particles: { clear() {} }, fired: new Set(), still: true, assets: {} });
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

test('intégrales du 3/2 (25,4 s) et du 5/2 (5 s), concours 3/2 (26,6 s) ; le prof dit « Bienvenue en 3/2 » puis « en 5/2 » ; le 5 flotte à 3,5 s', () => {
  const sc = (id) => SX.scenes.find((s) => s.id === id);
  assert.deepStrictEqual([sc('integrale32').duration, sc('integrale52').duration, sc('agro').duration], [25.4, 5, 26.6]);
  assert.deepStrictEqual([sc('integrale32').order, sc('integrale52').order, sc('agro').order], [4, 8, 6]);
  const texts = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fillText' ? (s) => texts.push(String(s)) : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} };
  sc('integrale52').draw(g, 3.5, api);
  assert.ok(texts.includes('5'), texts.join('|'));
  texts.length = 0; sc('integrale32').draw(g, 1.2, api);
  assert.ok(texts.join('').includes('Bienvenue en 3/2'), texts.join('|'));
  texts.length = 0; sc('integrale52').draw(g, 1.2, api);
  assert.ok(texts.join('').includes('Bienvenue en 5/2'), texts.join('|'));
  texts.length = 0; sc('integrale32').draw(g, 6, api);
  assert.ok(texts.join(' ').includes('270 places'), 'le prof prévient : prévoyez un plan B');
  texts.length = 0; sc('integrale32').draw(g, 12, api);
  assert.ok(texts.join(' ').includes('Ginette'), 'puis : mission impossible, sauf à rentrer dans la matrice');
  texts.length = 0; sc('integrale32').draw(g, 20, api);
  assert.ok(texts.join(' ').includes('persévérance'), 'enfin : la persévérance et le goût de l\'effort');
  // l'intégrale n'est plus écrite au tableau : elle flotte devant le prof, et bouge
  const a = SX.integraleFlot(1)(160, 30), b = SX.integraleFlot(3)(160, 30);
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 2, 'elle bouge');
  // le professeur : personnage inventé, costume sombre, lavallière, broche dorée
  const prof = SX.M.prof(0), cols = new Set(prof.faces.map((f) => f.c));
  assert.ok(cols.has('#8a1f3a') && cols.has('#ffd34e') && cols.has('#26304a'), [...cols].join());
  assert.ok(prof.faces.length < 450, `${prof.faces.length} faces`);
});

test('carte de France (15 s) : quatre coches vertes à 5 s ; les chattes préfèrent Maisons-Alfort, Nash kung-fu les éjecte', () => {
  const carte = SX.scenes.find((s) => s.id === 'carte');
  assert.deepStrictEqual([carte.duration, carte.order], [15, 9]);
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
  const dit = (t) => { const g = spyCtx(); carte.draw(g, t, api); return g.texts.join(' ').replace(/\s+/g, ' '); }; // bulles tapées lettre à lettre, sur plusieurs lignes
  assert.ok(dit(7.5).includes('Maisons-Alfort serait mieux !'), dit(7.5));
  assert.ok(dit(10.5).includes('Non, vive le cassoulet !'), dit(10.5));
  assert.ok(dit(12.2).includes('Mon nom est Nash !'), dit(12.2));
  const A = SX.carteActeurs;
  assert.ok(A(7).chats.length === 2 && A(7).chats.every((c) => Math.abs(c.x) < 0.8), 'les deux chattes à l\'écran');
  assert.ok(!A(8).nash && A(8.8).nash, 'Nash arrive après leur réplique');
  assert.ok(A(13.4).chats.every((c) => Math.abs(c.x) > 1.3 || c.y > 0.9), 'chattes éjectées de l\'écran');
  const n = SX.M.nash({ kungfu: true }), cols = new Set(n.faces.map((f) => f.c));
  assert.ok(cols.has('#f6f6f2') && cols.has('#141414'), 'bandeau blanc et ceinture noire');
});

test('Blagnac (6 s), puis la Garonne à vélo (7 s)', () => {
  const b = SX.scenes.find((s) => s.id === 'blagnac'), sc = SX.scenes.find((s) => s.id === 'toulouse');
  assert.deepStrictEqual([b.duration, b.order, sc.duration, sc.order], [6, 9.8, 7, 10]);
  assert.strictEqual(SX.copy.bienvenue, 'Bienvenue à Toulouse !');
});

test('plan ENVT (25,9 s) et logo pixel (lignes de même longueur, au plus 48 × 24)', () => {
  const sc = SX.scenes.find((s) => s.id === 'envt');
  assert.deepStrictEqual([sc.duration, sc.order], [25.9, 11]);
  const L = SX.LOGO_ENVT.map;
  assert.ok(L.length <= 24 && L[0].length <= 48);
  assert.ok(L.every((r) => r.length === L[0].length));
  assert.ok(L.join('').split('').every((c) => c === '.' || c in SX.LOGO_ENVT.pal));
});

test('écran de fin figé : pas de flot de cœurs ni de confettis répétés à la même image', () => {
  let bursts = 0;
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() { bursts++; } }, fired: new Set(), still: false, assets: {} };
  const envt = SX.scenes.find((s) => s.id === 'envt');
  for (let i = 0; i < 30; i++) envt.draw(ctx, envt.duration, api);
  assert.strictEqual(bursts, 0, 'à la fin du film (local = durée), plus de cœurs');
  for (let i = 0; i < 30; i++) envt.draw(ctx, 17, api);
  assert.ok(bursts <= 1, `cœurs à la même image : ${bursts}`);
  bursts = 0;
  for (let i = 0; i < 30; i++) envt.draw(ctx, 13, api);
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
  assert.ok(texts.join('').includes('JANSONDESAILLY'), texts.join('|')); // lettre par lettre, en perspective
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
  for (const t of [0, 3, 5.9]) assert.ok(SX.quaiLumiere(t) >= 0.3 && SX.quaiLumiere(t) <= 0.42, `ambiance ${SX.quaiLumiere(t)} à ${t} s`); // pénombre, mais lisible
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
  const yaws = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((t) => SX.toitsCamera(t).yaw);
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
    assert.ok(m.faces.length <= 1700, `${h} : ${m.faces.length} faces`);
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
  assert.ok(E.tige.length >= 15, `segments de tige : ${E.tige.length}`);
  for (let k = 2; k < E.tige.length; k++) { const [a, b] = [E.tige[k - 1], E.tige[k]]; assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1]) <= 0.15, 'crosse lisse'); }
  const dir = (k) => Math.atan2(E.tige[k][1] - E.tige[k - 1][1], E.tige[k][0] - E.tige[k - 1][0]);
  for (let k = 2; k < E.tige.length; k++) assert.ok(Math.abs(dir(k) - dir(k - 1)) <= 0.25, 'pas de coude dans la tige');
  const cs = new Set(SX.jansonDecor().faces.map((f) => f.c));
  for (const c of ['#e9dcae', '#c9c4b8', '#22408f', '#f1ede0']) assert.ok(cs.has(c), `couleur ${c} (enseigne, nez de marche, plaque, plan)`);
  assert.strictEqual(SX.copy.stationNom, 'Rue de la Pompe');
});

// --- Résultats des concours : Sixtine au milieu, têtes de chats et de chiens aux bords de l'écran ---
const runScene = (id, times) => {
  const sc = SX.scenes.find((x) => x.id === id), sfx = [], g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx: (n) => sfx.push(n) }, particles: { clear() {}, burst() {} }, fired: new Set(), still: false, assets: {} };
  for (const t of times) sc.draw(g, t, api);
  return sfx;
};

test('résultats : au moins 20 têtes de chats et 3 chiens qui passent la tête aux bords de l\'écran', () => {
  const T = SX.resultatTetes();
  assert.ok(T.filter((h) => h.kind === 'chat').length >= 20);
  assert.strictEqual(T.filter((h) => h.kind === 'chien').length, 3);
  for (const h of T) assert.ok(h.x < 50 || h.x > SX.W - 50 || h.y > SX.H - 30, `tête au bord : ${h.x}, ${h.y}`);
  assert.ok(T.some((h) => h.who === 'bridget') && T.some((h) => h.who === 'bebe') && T.some((h) => h.who === 'nash'));
});

test('agro : roulement de tambour (3 s), chats déçus dont un qui pleure, la vache, le petit chat, et c\'est reparti', () => {
  const E = (t) => SX.resultatEtat('agro', t);
  assert.ok(E(0.5).tambour && E(2.9).tambour && !E(3.5).tambour);
  assert.strictEqual(E(1).humeur, 'attente');
  const moods = SX.resultatTetes().map((h, i) => SX.resultatHumeur('agro', 5, i));
  assert.ok(moods.filter((m) => m === 'decu').length >= 15 && moods.filter((m) => m === 'pleure').length === 1, moods.join());
  assert.ok(E(8).vache && E(8).bulle === SX.copy.agroVache);
  assert.ok(E(15).bulle === SX.copy.petitChat);
  assert.ok(!E(25.5).reparti && E(25.7).reparti);
  assert.strictEqual(SX.copy.agroVache, 'Agro, c\'est super quand même !');
  assert.strictEqual(SX.copy.petitChat, 'Non, elle veut soigner les animaux !');
  const sfx = runScene('agro', [0.2, 3.1, 6.8, 14.5, 22.4, 25.7]);
  for (const n of ['roulement', 'stamp', 'moo', 'meow']) assert.ok(sfx.includes(n), n);
});

test('véto : même scène, puis un chat rockeur fait un riff et chats et chiens dansent', () => {
  const sc = SX.scenes.find((x) => x.id === 'veto');
  assert.ok(sc.order > 8 && sc.order < 9 && sc.duration >= 7);
  const E = (t) => SX.resultatEtat('veto', t);
  assert.ok(E(1).tambour && !E(1).rock);
  assert.ok(E(5).rock && E(5).humeur === 'danse');
  assert.ok(SX.resultatTetes().every((h, i) => SX.resultatHumeur('veto', 6, i) === 'danse'));
  const sfx = runScene('veto', [0.2, 3.1, 4.1]);
  for (const n of ['roulement', 'stamp', 'daftriff']) assert.ok(sfx.includes(n), n);
});

test('matrice : la techno French house commence avec les chats DJ (grosse caisse à chaque temps, filtre qui s\'ouvre, pompe)', () => {
  assert.strictEqual(SX.musicFor('matrice'), 'electro');
  const tr = SX.tracks.electro;
  assert.ok(tr.filter && tr.filter.from < tr.filter.to, 'filtre passe-bas qui s\'ouvre');
  assert.ok(tr.pump > 0, 'effet de pompe');
  for (let i = 0; i < tr.drums.length; i += 2) assert.ok('kc'.includes(tr.drums[i]), 'grosse caisse à chaque temps');
});

test('matrice : les chats DJ hochent la tête en rythme, LED animées', () => {
  const a = SX.M.djCat('argent', { nod: 0 }), b = SX.M.djCat('argent', { nod: 0.3 });
  assert.notDeepStrictEqual(a.verts[a.verts.length - 1], b.verts[b.verts.length - 1]);
  const led = (o) => SX.M.djCat('argent', o).faces.filter((f) => f.e).map((f) => f.c).join();
  assert.notStrictEqual(led({ led: 0 }), led({ led: 1 }));
  assert.strictEqual(SX.matriceHochement(0.5), 0, 'immobiles avant de jouer');
  assert.ok(SX.matriceHochement(4.25) !== SX.matriceHochement(4.5));
});

test('matrice : quand les chats DJ commencent à jouer, le fond devient disco (boule à facettes, rayons)', () => {
  assert.strictEqual(SX.matriceDisco(3), 0);
  assert.strictEqual(SX.matriceDisco(5), 1);
  const fills = [], g = new Proxy({ fillStyle: '#000' }, { get: (o, k) => (k in o ? o[k] : k === 'fill' || k === 'fillRect' ? () => fills.push(o.fillStyle) : k === 'measureText' ? () => ({ width: 5 }) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} };
  SX.scenes.find((x) => x.id === 'matrice').draw(g, 6, api);
  assert.ok(fills.includes('#cfd6e0'), 'facettes de la boule à facettes');
});

test('quai : le nom de la station se lit sur les plaques émaillées (en perspective)', () => {
  const texts = [], g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fillText' ? (s) => texts.push(String(s)) : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const api = { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} };
  SX.scenes.find((s) => s.id === 'quai').draw(g, 2, api);
  const all = texts.join('');
  assert.ok((all.match(/RuedelaPompe/g) || []).length >= 2, all);
});

test('résultats : roulement de tambour de 3 s qui accélère, frappé à baguettes alternées par un chat bien visible', () => {
  const coups = SX.roulementCoups();
  assert.ok(coups.length >= 20, `coups : ${coups.length}`);
  assert.ok(coups[0] < 0.3 && coups[coups.length - 1] > 2.6 && coups[coups.length - 1] < 3);
  const gap = (i) => coups[i + 1] - coups[i];
  assert.ok(gap(coups.length - 2) < gap(0) * 0.6, 'le roulement accélère');
  // juste après un coup, la baguette de cette main est basse ; l'autre est levée
  const t = coups[5] + 0.01, [g, d] = SX.baguettes(t);
  assert.ok(Math.abs(g - d) > 0.3, `${g} ${d}`);
  // le chat dépasse la batterie : tête et poitrail au-dessus de la cymbale ? au-dessus de la caisse claire
  assert.ok(SX.BATTEUR.tete > 0.95, `tête à ${SX.BATTEUR.tete}`);
});

test('bulles de dialogue : bulle arrondie cernée, texte réparti sur plusieurs lignes, taille fixée dès la première lettre', () => {
  const lignes = SX.bulleLignes('Non, elle veut soigner les animaux !', 120);
  assert.ok(lignes.length >= 2, JSON.stringify(lignes));
  assert.strictEqual(lignes.join(' '), 'Non, elle veut soigner les animaux !');
  for (const l of lignes) assert.ok(SX.textWidth(l) <= 120, l);
  const rec = (n) => { const ops = [], g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => ops.push([k, o.strokeStyle, ...a])), set: (o, k, v) => { o[k] = v; return true; } }); const r = SX.bulle(g, 'Agro, c\'est super quand même !', 160, 60, 200, 100, n); return { ops, r }; };
  const a = rec(3), b = rec(Infinity);
  assert.deepStrictEqual(a.r, b.r, 'même cadre pendant la frappe');
  assert.ok(b.ops.some(([k]) => k === 'stroke'), 'contour');
  assert.ok(b.ops.filter(([k]) => k === 'lineTo').length >= 24, 'coins arrondis');
});

test('la vache est détaillée : yeux, naseaux, oreilles, cornes, taches, pis, sabots, queue à touffe, cloche', () => {
  const cow = SX.M.cow(0), cols = new Set(cow.faces.map((f) => f.c));
  for (const c of ['#ffffff', '#1d1b1e', '#f2b8b8', '#e8dcc0', '#d9b44a', '#3a2e26']) assert.ok(cols.has(c), c);
  assert.ok(cow.faces.length >= 300 && cow.faces.length <= 700, `faces : ${cow.faces.length}`);
});

test('les animaux parlent dans des bulles : Bridget s\'impatiente pendant le roulement, Bébé-chat et Nash fêtent la véto', () => {
  const T = SX.resultatTetes(), who = (id, t) => SX.resultatBulles(id, t).map((b) => T[b.tete].who);
  assert.ok(who('agro', 2).includes('bridget'));
  assert.ok(who('veto', 2).includes('bridget'));
  assert.ok(who('veto', 5).includes('bebe'));
  assert.ok(who('veto', 7).includes('nash'));
  for (const id of ['agro', 'veto']) for (const t of [0.5, 4, 9]) assert.ok(SX.resultatBulles(id, t).length <= 1, 'une bulle à la fois');
});

test('une bulle d\'une seule ligne est aussi large que son texte', () => {
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const [, , w] = SX.bulle(g, 'Alors ? Alors ?', 160, 90, 160, 120);
  assert.ok(w >= SX.textWidth('Alors ? Alors ?') + 10, `largeur ${w}`);
});

test('rentrées : gravité du moment devant la porte (orage, éclair et tonnerre), les chats n\'arrivent qu\'ensuite', () => {
  assert.strictEqual(SX.rentreeGravite(1), 1);
  assert.strictEqual(SX.rentreeGravite(5), 0);
  for (const id of ['rentree24', 'rentree25']) {
    const sfx = [], api = { audio: { sfx: (n) => sfx.push(n) }, particles: { clear() {}, burst() {} }, fired: new Set(), still: false, assets: {} };
    const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 5 }) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
    const sc = SX.scenes.find((s) => s.id === id);
    for (let t = 0; t < 3.5; t += 0.1) sc.draw(g, t, api);
    assert.ok(sfx.includes('tonnerre'), `${id} : ${sfx}`);
    assert.ok(!sfx.includes('riff') && !sfx.includes('roulement'), `${id} : les chats attendent (${sfx})`);
    for (let t = 3.5; t < 7; t += 0.1) sc.draw(g, t, api);
    assert.ok(sfx.includes(id === 'rentree24' ? 'roulement' : 'riff'), `${id} : ${sfx}`);
  }
});

test('les mots de la prépa n\'apparaissent que lorsque Sixtine est devant la porte de Janson, et tous avant la fin du plan', () => {
  for (const [rer, fin, n] of [[true, 18, 4], [false, 7, 4], [false, 7, 8]]) {
    const t0 = SX.jansonDevantPorte(rer), p = SX.jansonPose(t0, rer);
    assert.ok(Math.abs(p.x) < 0.05 && p.z > 3, 'face à la porte, dans l\'axe');
    assert.deepStrictEqual(SX.jansonMots(rer, t0 - 0.05, n, fin), []);
    const vus = new Set();
    for (let t = t0; t < fin; t += 0.02) for (const m of SX.jansonMots(rer, t, n, fin)) vus.add(m.i);
    assert.strictEqual(vus.size, n);
    assert.deepStrictEqual(SX.jansonMots(rer, fin - 0.01, n, fin), []);
  }
});

test('chambre : Sixtine travaille dur à son bureau, la nuit ; la pile de livres monte, l\'horloge file, les chattes veillent', () => {
  for (const [id, annee] of [['chambre', 'spe'], ['chambre52', '52']]) {
    const sc = SX.scenes.find((x) => x.id === id);
    assert.strictEqual(sc.duration, 6);
    assert.ok(SX.chambrePile(5.5, annee) > SX.chambrePile(0.5, annee) + 4, 'la pile monte');
    assert.ok(SX.chambreHeure(5.5, annee) - SX.chambreHeure(0.5, annee) >= 3, 'les heures défilent');
  }
  assert.ok(SX.chambrePile(3, '52') > SX.chambrePile(3, 'spe'), 'plus de livres en 5/2');
  // bureau dans l'angle de la pièce, Sixtine vue de dos, en vue isométrique (caméra lointaine, focale longue), sans fenêtre
  const cam = SX.chambreCamera(3), six = SX.CHAMBRE_SIXTINE;
  assert.ok(cam.pos[2] > six[2] + 3 && cam.pos[0] > six[0] + 3 && cam.pos[1] > 4, `caméra ${cam.pos}`);
  assert.ok(cam.f > 600, 'focale longue (presque isométrique)');
  const cols = new Set(SX.chambreDecor().faces.map((f) => f.c));
  assert.ok(!cols.has('#1c2640') && !cols.has('#f2efe6'), 'pas de fenêtre');
  assert.deepStrictEqual(SX.CHAMBRE_CHATS.map((c) => c.surBureau), [true, true], 'les deux chattes sur le bureau');
  assert.strictEqual(SX.musicFor('chambre', 1), 'rock');
  assert.strictEqual(SX.musicFor('chambre52', 1), 'electro');
});

test('chambre : aussi en Math Sup ; plus de livres et de fiches au mur d\'année en année ; molécules qui jaillissent ; petit bureau', () => {
  assert.strictEqual(SX.scenes.find((x) => x.id === 'chambreSup').duration, 5);
  const ans = ['sup', 'spe', '52'], f = ans.map((a) => SX.chambreFiches(a).length), l = ans.map((a) => SX.chambreLivres(a).reduce((x, y) => x + y)), p = ans.map((a) => SX.chambrePile(3, a));
  for (let i = 1; i < 3; i++) { assert.ok(f[i] > f[i - 1], `fiches ${f}`); assert.ok(l[i] >= l[i - 1] && p[i] > p[i - 1], `livres ${l} ${p}`); }
  assert.ok(f[0] >= 10 && f[2] >= 40, `fiches ${f}`);
  assert.ok(SX.chambreMolecules(3, 1.5).length >= 3);
  assert.ok(SX.CHAMBRE_BUREAU[1] - SX.CHAMBRE_BUREAU[0] <= 2.1, 'bureau plus petit');
});

test('sortie du métro : le plan s\'ouvre au-dessus des marches, en plongée, et on voit Sixtine les monter', () => {
  for (const t of [0.5, 1.5, 2.5]) {
    const cam = SX.jansonCamera(t, true), s = SX.jansonPose(t, true);
    const marche = SX.P3.project([-11.5, -0.8, -5.6], cam), elle = SX.P3.project([s.x, s.y + 1, s.z], cam);
    assert.ok(marche && marche[2] < 6 && marche[0] > 40 && marche[0] < 280 && marche[1] > 30 && marche[1] < 170, `marches à ${t} s : ${marche}`);
    assert.ok(elle && elle[0] > 30 && elle[0] < 290 && elle[1] > 20 && elle[1] < 170, `Sixtine à ${t} s : ${elle}`);
  }
});

test('Blagnac : l\'A350 descend, touche la piste au moment prévu, freine, et reste dans le cadre', () => {
  const T = SX.BLAGNAC_TOUCHER;
  assert.ok(SX.blagnacAvion(0).y > SX.blagnacAvion(T - 1).y && SX.blagnacAvion(T - 1).y > SX.blagnacAvion(T).y, 'descente');
  assert.ok(Math.abs(SX.blagnacAvion(T + 1).y - SX.blagnacAvion(T).y) < 1e-9, 'roule sur la piste');
  const v = (t) => SX.blagnacAvion(t + 0.1).x - SX.blagnacAvion(t).x;
  assert.ok(v(T + 2.5) < v(T + 0.2), 'freine');
  for (let t = 0; t <= 6; t += 0.25) {
    const q = SX.P3.project([SX.blagnacAvion(t).x, SX.blagnacAvion(t).y, 0], SX.blagnacCamera(t));
    assert.ok(q && q[0] > 15 && q[0] < 305 && q[1] > 10 && q[1] < 170, `avion à ${t} s : ${q}`);
  }
});

test('Garonne : Sixtine reste dans le cadre en traversant un pont détaillé (arches, oculi, avant-becs, balustres, lampadaires)', () => {
  for (let t = 0; t <= 7; t += 0.25) {
    const q = SX.P3.project([SX.toulouseX(t), 1, 0.9], SX.toulouseCamera(t));
    assert.ok(q && q[0] > 60 && q[0] < 260 && q[1] > 30 && q[1] < 150, `Sixtine à ${t} s : ${q}`);
  }
  const tr = SX.toulouseTroncons()[3], cols = (m) => new Set(m.faces.map((f) => f.c));
  assert.ok(cols(tr.detail).has('#3a2420'), 'oculus');
  assert.ok(tr.pres.faces.some((f) => f.c === '#ffe7a0' && f.e), 'lanternes allumées');
  assert.ok(tr.pres.faces.filter((f) => f.c === '#ead9bf').length >= 6 * 22, 'balustres');
  // la Garonne remplit le bas du cadre, sous le pont
  const cam = SX.toulouseCamera(0), pied = (x) => SX.P3.project([x, SX.TOULOUSE_PONT.WY, SX.TOULOUSE_PONT.ZF], cam);
  assert.ok(pied(SX.toulouseX(0)) && pied(SX.toulouseX(0))[1] < 160, 'pied du pont et Garonne dans le cadre');
  assert.ok([-28, -17, 0].every((p) => { const q = pied(p); return q && q[0] > -10 && q[0] < 330; }), 'piles dans le plan large');
});

test('ENVT : Nash accueille Sixtine, les chattes sautent du panier et jouent avec lui', () => {
  const A = SX.envtAccueil, d = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]);
  assert.ok(d(A(0).nash, A(0).velo) > 10 && d(A(3).nash, A(3).velo) < 2, 'Nash accourt jusqu\'à Sixtine');
  assert.ok(A(1).chats.every((c) => c.sit), 'les chattes dans le panier');
  for (const t of [3.5, 4.2, 4.9]) for (const c of A(t).chats) assert.ok(!c.sit && d(c.p, A(t).nash) < 0.8, `chatte près de Nash à ${t} s`);
  assert.ok(Math.abs(A(3.5).nashRy - A(4.5).nashRy) > 1, 'Nash tourne avec elles');
});

test('ENVT : sur la photo de famille arrivent vache, moutons, chiens, serpents et hiboux ; puis Bravo, papa et les cœurs', () => {
  const kinds = new Set(SX.envtAnimaux(0).map((a) => a.k));
  for (const k of ['vache', 'mouton', 'chien', 'serpent', 'hibou', 'nash', 'bridget', 'bebe']) assert.ok(kinds.has(k), k);
  const debut = SX.envtAnimaux(0), fin = SX.envtAnimaux(3);
  debut.forEach((a, i) => { assert.ok(Math.abs(a.p[0]) > 3 || a.p[1] > 2, `${a.k} hors de la photo au début`); assert.ok(Math.abs(fin[i].p[0] - a.x) < 1e-6, `${a.k} en place`); });
  assert.ok(SX.ENVT_BRAVO > 12 + 2 && SX.ENVT_BRAVO < SX.scenes.find((x) => x.id === 'envt').duration - 3);
  assert.strictEqual(SX.copy.signature, 'Papa ♥');
  for (const k of ['sheep', 'snake', 'owl']) assert.ok(SX.M[k]().faces.length <= 200, k);
});

test('ENVT : un drone tournoie autour de l\'école en briques rouges (3D) avant l\'amphithéâtre', () => {
  assert.strictEqual(SX.scenes.find((x) => x.id === 'envt').duration, 25.9);
  assert.deepStrictEqual([1, 3, 6, 11, 14].map(SX.envtPhase), ['logo', 'drone', 'accueil', 'amphi', 'famille']);
  const ang = (t) => { const p = SX.envtDroneCamera(t).pos; return Math.atan2(p[2], p[0]); };
  assert.ok(Math.abs(ang(4.9) - ang(1.6)) > 0.9, 'le drone tourne autour de l\'école');
  const cols = new Set(SX.envtCampus().faces.map((f) => f.c));
  for (const c of ['#b1543d', '#a8452e', '#f2efe6']) assert.ok(cols.has(c), c);
});

test('bête à concours : de plus en plus, de la rentrée 2025 aux résultats de véto (bandeau, puis rubans, puis poignets dorés)', () => {
  const B = SX.BETE;
  assert.ok(B.rentree25 > 0 && B.rentree25 < B.chambre52 && B.chambre52 < B.veto, JSON.stringify(B));
  const faces = (k) => SX.M.sixtine({ outfit: 'sweat', beast: k }).faces.length;
  assert.ok(faces(0) < faces(B.rentree25) && faces(B.rentree25) < faces(B.chambre52) && faces(B.chambre52) < faces(B.veto));
  const cols = new Set(SX.M.sixtine({ outfit: 'sweat', beast: B.veto }).faces.map((f) => f.c));
  assert.ok(cols.has('#ffd34e'), 'poignets dorés');
});

test('agro : il a manqué un poil de chat ; « bête à concours » ; puis le chat rockeur, en gros plan, active les DaftCat', () => {
  const T = SX.resultatTetes(), B = (t) => SX.resultatBulles('agro', t), E = (t) => SX.resultatEtat('agro', t);
  assert.strictEqual(SX.copy.poilDeChat, 'Il a manqué d\'un poil de chat pour avoir véto !');
  assert.strictEqual(SX.copy.agroSuper, 'C\'est super bien d\'avoir eu Agro en 3/2');
  assert.strictEqual(SX.copy.dejaBete, 'C\'est déjà une bête à concours !');
  assert.strictEqual(SX.copy.daftCat, 'Il est temps d\'activer le groupe DaftCat !');
  const dit = (t) => B(t).map((b) => b.texte());
  assert.deepStrictEqual(dit(4.5), [SX.copy.poilDeChat]);
  assert.deepStrictEqual(dit(10), [SX.copy.agroSuper]);
  assert.deepStrictEqual(dit(13), [SX.copy.dejaBete]);
  assert.strictEqual(B(10)[0].tete, B(13)[0].tete, 'le même chat');
  for (const b of [...B(4.5), ...B(10)]) assert.strictEqual(T[b.tete].kind, 'chat');
  assert.ok(!E(22.2).rockeur && E(23).rockeur && !E(25.7).rockeur);
  for (let t = 0; t < 26.6; t += 0.1) assert.ok(B(t).length + (E(t).bulle ? 1 : 0) + (E(t).rockeur ? 1 : 0) <= 1, `une réplique à la fois (${t.toFixed(1)} s)`);
  assert.strictEqual(typeof SX.rockeurGrosPlan, 'function');
});

test('agro : Shaman Victor, le cousin, surgit en chamane après le petit chat, conseille la 5/2 dans une bulle, puis repart', () => {
  const E = (t) => SX.resultatEtat('agro', t), V = SX.victorEtat;
  assert.strictEqual(SX.copy.cousinVictor, 'Tente la 5/2, je l\'ai fait pour rentrer à l\'ENSTA ! Force à toi, cousine !');
  assert.strictEqual(SX.copy.chamane, 'Shaman Victor');
  assert.strictEqual(V(16), null, 'pas encore là pendant le petit chat');
  assert.ok(V(16.7).k < 0.2 && V(16.7).fumees.length === 1, 'il surgit d\'un nuage de fumée');
  assert.strictEqual(V(18).k, 1);
  assert.ok(V(22.28).k === 0 && V(22.28).fumees.length === 1, 'il repart dans la fumée');
  assert.strictEqual(V(23), null);
  let de = null, a = null;
  for (let t = 0; t < 26.6; t += 0.05) if (E(t).bulle === SX.copy.cousinVictor) { if (de === null) de = t; a = t + 0.05; }
  assert.ok(de >= 16.9 && E(de - 0.1).bulle === SX.copy.petitChat, 'il répond au petit chat');
  assert.ok(a - de >= SX.lecture(SX.copy.cousinVictor) && !E(a + 0.1).rockeur && E(a + 0.6).rockeur, `${(a - de).toFixed(2)} s, avant le chat rockeur`);
  for (let t = de; t < a; t += 0.1) assert.ok(V(t).k === 1, 'il reste là tant qu\'il parle');
  const vraie = SX.bulle, vu = [];
  SX.bulle = (g, s, ...r) => { vu.push(s); return vraie(g, s, ...r); };
  try { runScene('agro', [19]); } finally { SX.bulle = vraie; }
  assert.deepStrictEqual(vu, [SX.copy.cousinVictor]);
  const sfx = runScene('agro', [16.65, 21.9]);
  assert.ok(sfx.includes('magie') && sfx.includes('pouf'), sfx.join());
});

test('rue de Janson : des passants marchent (certains sous un parapluie), un coupé passe ; fleurs à la grille', () => {
  const a = SX.jansonPassants(0), b = SX.jansonPassants(2);
  assert.ok(a.length >= 4 && a.some((p) => p.umb), 'passants, parapluies');
  a.forEach((p, i) => assert.ok(Math.hypot(b[i].pos[0] - p.pos[0], b[i].pos[2] - p.pos[2]) > 2, 'ils avancent'));
  const v0 = SX.jansonVoiture(6.3, 6.3).pos, v1 = SX.jansonVoiture(8.3, 6.3).pos;
  assert.ok(v0[0] - v1[0] >= 15 && v0[2] > 6.15, 'le coupé roule sur la chaussée, vers −x');
  assert.ok(SX.M.coupe().faces.some((f) => f.e && f.c === '#d0242a'), 'feux arrière en bandeau');
  const cs = SX.jansonLayers().relief.faces.map((f) => f.c);
  assert.ok(['#e0475a', '#f2c94c', '#b06ad9'].filter((c) => cs.includes(c)).length >= 2, 'fleurs');
});

test('matrice : gros plans 2D d\'une seconde, Bridget puis Bébé-chat derrière leur visière, chacune fait un clin d\'œil', () => {
  assert.strictEqual(SX.matriceGrosPlan(0.2).who, 'bridget');
  assert.strictEqual(SX.matriceGrosPlan(1.2).who, 'bebe');
  assert.strictEqual(SX.matriceGrosPlan(2.1), null);
  for (const i of [0, 1]) { assert.strictEqual(SX.matriceGrosPlan(i + 0.1).clin, 0); assert.ok(SX.matriceGrosPlan(i + 0.55).clin > 0.9); }
  const fills = [], g = new Proxy({ fillStyle: '#000' }, { get: (o, k) => (k in o ? o[k] : k === 'fill' || k === 'fillRect' ? () => fills.push(o.fillStyle) : k === 'measureText' ? () => ({ width: 5 }) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  SX.scenes.find((x) => x.id === 'matrice').draw(g, 0.5, { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} });
  assert.ok(fills.includes(SX.PELAGES.bridget.c) && fills.includes('#c9ced6'), 'pelage de Bridget sous le casque argent');
});

test('chaque parole est dans une bulle, qui reste assez longtemps pour être lue', () => {
  const vraie = SX.bulle, vu = [];
  SX.bulle = (g, s, ...r) => { vu.push(s); return vraie(g, s, ...r); };
  try {
    const g = new Proxy({ fillStyle: '#000' }, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 5 }) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
    const api = { audio: { sfx() {} }, particles: { clear() {}, burst() {} }, fired: new Set(), still: true, assets: {} };
    const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'src', 'scenes');
    const parlantes = new Set(['agro', 'veto', 'carte', 'integrale32', 'integrale52', 'envt']);
    const dits = new Set();
    for (const sc of SX.scenes.filter((x) => parlantes.has(x.id))) {
      const fenetres = {}; let avant = new Set();
      for (let t = 0; t < sc.duration; t += 0.05) {
        vu.length = 0; sc.draw(g, t, api); const ici = new Set(vu);
        for (const s of ici) { dits.add(s); if (!avant.has(s)) (fenetres[s] = fenetres[s] || []).push([t, t]); const f = fenetres[s]; f[f.length - 1][1] = t + 0.05; }
        avant = ici;
      }
      for (const [s, fs2] of Object.entries(fenetres)) for (const [a, b] of fs2) assert.ok(b - a >= SX.lecture(s) - 0.06, `${sc.id} : « ${s} » ${(b - a).toFixed(2)} s < ${SX.lecture(s).toFixed(2)} s`);
    }
    for (const k of ['amisReves', 'amisOui', 'amisTravail', 'bienvenue32', 'planB', 'missionImpossible', 'perseverance', 'bienvenue52', 'maisonsAlfort', 'cassoulet', 'monNom', 'agroVache', 'petitChat', 'cousinVictor', 'alorsAlors', 'poilDeChat', 'agroSuper', 'dejaBete', 'elleLaFait', 'ouaf', 'daftCat']) assert.ok(dits.has(SX.copy[k]), `${k} en bulle`);
  } finally { SX.bulle = vraie; }
});

test('cours de maths : le tableau est rempli de matrices et de calculs d\'endomorphismes', () => {
  const texts = [], g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'fillText' ? (s) => texts.push(String(s)) : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  SX.coursAuTableau(g, (u, v) => [u, v, 1]);
  const all = texts.join(' | ');
  for (const s of ['P⁻¹ A P = D =', 'Ker u ⊕ Im u', 'χA(X)', 'Sp(A)']) assert.ok(all.includes(s), s);
  assert.ok(texts.length >= 40, `${texts.length} écritures`);
});

test('toits : immeubles lointains en volumes (hauteurs et largeurs variées, comble à deux pentes, pignons, souches)', () => {
  const ks = SX.TOITS_LOINS;
  assert.ok(Math.max(...ks) * 26 >= 800, 'des îlots jusqu\'à l\'horizon (800 m et plus)');
  for (const k of ks) {
    const R = SX.toitsLoin(k), H = new Set(R.list.map((b) => b.H)), W = new Set(R.list.map((b) => b.w));
    assert.ok(H.size >= 3 && W.size >= 3, `îlot ${k} : ${H.size} hauteurs, ${W.size} largeurs`);
    assert.ok(R.list.some((b, i) => i && b.x > R.list[i - 1].x + R.list[i - 1].w + 5), `îlot ${k} : rues transversales`);
  }
  const b = SX.toitsLoin(5).list[3], ys = (f) => f.i.map((n) => b.mesh.verts[n][1]), zs = (f) => f.i.map((n) => b.mesh.verts[n][2]);
  const pentes = b.mesh.faces.filter((f) => Math.max(...ys(f)) > Math.min(...ys(f)) && Math.max(...zs(f)) > Math.min(...zs(f)) + 0.1);
  assert.ok(pentes.length >= 3, `comble à pentes : ${pentes.length} faces inclinées`);
  assert.ok(new Set(pentes.map((f) => f.c)).size >= 2, 'brisis et terrasson de teintes différentes');
  assert.ok(b.mesh.faces.filter((f) => f.i.length === 7).length === 2, 'deux pignons');
  assert.ok(SX.toitsLoin(5).list.filter((x) => x.souche).length >= 5, 'souches de cheminée');
  assert.ok(SX.toitsLoin(5).list.some((x) => x.deco) && SX.toitsLoin(5).list.some((x) => x.lits), 'fenêtres et lucarnes, quelques-unes allumées');
  assert.ok(SX.toitsReperes().length >= 2, 'un dôme et un clocher au loin');
});

test('toits : budget de la ville (hors tour Eiffel) tenu sur tout le plan', () => {
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  for (let t = 0; t <= 10; t += 0.25) {
    SX.facesDrawn = 0; SX.toitsVille(g, t);
    assert.ok(SX.facesDrawn <= 2900, `${t} s : ${SX.facesDrawn} faces`);
  }
});

test('toits : une trouée de soleil s\'ouvre au milieu du plan, dore une partie des toits, la pluie cesse', () => {
  assert.strictEqual(SX.toitsSoleil(0), 0);
  assert.strictEqual(SX.toitsSoleil(3), 0);
  assert.ok(SX.toitsSoleil(5) > 0.2 && SX.toitsSoleil(5) < 0.8);
  assert.strictEqual(SX.toitsSoleil(9), 1);
  for (let t = 0; t < 10; t += 0.5) assert.ok(SX.toitsSoleil(t + 0.5) >= SX.toitsSoleil(t));
  const lit = (t) => SX.TOITS_LOINS.flatMap((k) => SX.toitsLoin(k).list.map((b) => SX.toitsEclaire(b.x + b.w / 2, -k * 26 - 6, t))).filter((e) => e > 0.3).length;
  assert.strictEqual(lit(2), 0, 'rien d\'éclairé sous la pluie');
  assert.ok(lit(8) >= 20, `${lit(8)} immeubles au soleil`);
  assert.ok(lit(8) < SX.TOITS_LOINS.reduce((n, k) => n + SX.toitsLoin(k).list.length, 0) / 4, 'une partie seulement');
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'scenes', '00b-toits.js'), 'utf8');
  assert.match(src, /0\.55 \* \(1 - 0\.9 \* s\)/, 'la pluie s\'estompe avec le soleil');
});
