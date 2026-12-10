// Rendu d'images fixes sans navigateur : canevas logiciel minimal, sortie 640×360 (2 pixels par unité logique), en PPM.
// Usage : node tools/preview.js <dossier de sortie> <t1> <t2> ...
// Les photos sont lues dans build/assets.json (écrit par tools/preview_assets.py).
// Textes : police bitmap de tools/bitfont.js à la taille demandée (approximation de la police vectorielle).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const { font: BITFONT } = require('./bitfont.js');
require('./load.js')();
if (process.env.PREVIEW_PATCH) require(path.resolve(process.env.PREVIEW_PATCH)); // retouche de débogage (masquer un calque, etc.)
const K = 2, OW = SX.W * K, OH = SX.H * K;

function parseColor(c) {
  if (c && c.stops) { // dégradé : couleur moyenne
    const cs = c.stops.map(parseColor).filter(Boolean);
    return cs.length ? [0, 1, 2, 3].map((k) => cs.reduce((a, q) => a + q[k], 0) / cs.length) : null;
  }
  if (typeof c !== 'string') return null;
  if (c[0] === '#') {
    const h = c.slice(1), full = h.length <= 4 ? [...h].map((x) => x + x).join('') : h;
    const n = (i) => parseInt(full.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), full.length >= 8 ? n(6) / 255 : 1];
  }
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (m) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
  return null;
}

function makeCtx(buf) {
  const st = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, lineWidth: 1, font: '8px sans', textAlign: 'left', textBaseline: 'top' }, stack = [];
  let pathPts = [], sub = [];
  const plot = (x, y, col) => { // coordonnées de sortie
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= OW || y >= OH || !col) return;
    const al = col[3] * st.globalAlpha, i = (y * OW + x) * 3;
    for (let k = 0; k < 3; k++) buf[i + k] = Math.round(buf[i + k] * (1 - al) + col[k] * al);
  };
  const allPaths = () => pathPts.concat(sub.length ? [sub] : []);
  const ctx = {
    imageSmoothingEnabled: true,
    save() { stack.push({ ...st }); }, restore() { Object.assign(st, stack.pop()); },
    setTransform() {}, translate() {}, scale() {}, rotate() {},
    fillRect(x, y, w, h) {
      const col = parseColor(st.fillStyle);
      for (let yy = Math.round(y * K); yy < Math.round((y + h) * K); yy++) for (let xx = Math.round(x * K); xx < Math.round((x + w) * K); xx++) plot(xx, yy, col);
    },
    strokeRect(x, y, w, h) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.stroke(); },
    beginPath() { pathPts = []; sub = []; },
    moveTo(x, y) { if (sub.length) pathPts.push(sub); sub = [[x * K, y * K]]; },
    lineTo(x, y) { sub.push([x * K, y * K]); },
    quadraticCurveTo(cx, cy, x, y) {
      const [x0, y0] = sub[sub.length - 1]; cx *= K; cy *= K; x *= K; y *= K;
      for (let k = 1; k <= 12; k++) { const u = k / 12; sub.push([(1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y]); }
    },
    arc(cx, cy, r, a0, a1) { for (let k = 0; k <= 24; k++) { const a = a0 + (a1 - a0) * k / 24; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } },
    closePath() { if (sub.length) sub.push(sub[0]); },
    fill() { // règle non nulle : des faces superposées dans un même tracé restent pleines
      const col = parseColor(st.fillStyle), polys = allPaths();
      for (let y = 0; y < OH; y++) {
        const yc = y + 0.5, xs = [];
        for (const p of polys) for (let i = 0; i < p.length; i++) {
          const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
          if (y0 <= yc && y1 > yc) xs.push([x0 + (yc - y0) / (y1 - y0) * (x1 - x0), 1]);
          else if (y1 <= yc && y0 > yc) xs.push([x0 + (yc - y0) / (y1 - y0) * (x1 - x0), -1]);
        }
        xs.sort((a, b) => a[0] - b[0]);
        let wind = 0;
        for (let i = 0; i < xs.length; i++) {
          const prev = wind; wind += xs[i][1];
          if (prev !== 0 && i > 0) for (let x = Math.round(xs[i - 1][0]); x < Math.round(xs[i][0]); x++) plot(x, y, col);
        }
      }
    },
    stroke() {
      const col = parseColor(st.strokeStyle), w = Math.max(1, Math.round(st.lineWidth * K));
      for (const p of allPaths()) for (let i = 0; i + 1 < p.length; i++) {
        const [x0, y0] = p[i], [x1, y1] = p[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
        for (let k = 0; k <= n; k++) for (let d = 0; d < w; d++) plot(x0 + (x1 - x0) * k / n + d, y0 + (y1 - y0) * k / n, col);
      }
    },
    drawImage(im, x, y, w, h) {
      if (!im || !im.data) return;
      const X = x * K, Y = y * K, Wd = w * K, Hd = h * K;
      for (let yy = 0; yy < Hd; yy++) for (let xx = 0; xx < Wd; xx++) {
        const sx = Math.floor(xx * im.naturalWidth / Wd), sy = Math.floor(yy * im.naturalHeight / Hd), i = (sy * im.naturalWidth + sx) * 3;
        plot(X + xx, Y + yy, [im.data[i], im.data[i + 1], im.data[i + 2], 1]);
      }
    },
    measureText(str) { return { width: [...str].length * 0.6 * fontSize() }; },
    fillText(str, x, y) {
      const size = fontSize() * K, cell = size / 8, adv = 6 * cell, col = parseColor(st.fillStyle);
      let x0 = x * K, y0 = y * K;
      const wpx = [...str].length * adv;
      if (st.textAlign === 'center') x0 -= wpx / 2; else if (st.textAlign === 'right') x0 -= wpx;
      if (st.textBaseline === 'middle') y0 -= size / 2; else if (st.textBaseline === 'alphabetic' || st.textBaseline === 'bottom') y0 -= size;
      for (const ch of str) {
        const gl = BITFONT[ch] || BITFONT['?'];
        gl.r.forEach((row, r) => { for (let c = 0; c < 5; c++) if (row[c] === '#') for (let a = 0; a < cell; a++) for (let b = 0; b < cell; b++) plot(x0 + c * cell + a, y0 + (r + gl.o) * cell + b + cell * 0.5, col); });
        x0 += adv;
      }
    },
    createRadialGradient() { const stops = []; return { stops, addColorStop(k, c) { stops.push(c); } }; },
    createLinearGradient() { const stops = []; return { stops, addColorStop(k, c) { stops.push(c); } }; }, // rendu : moyenne des couleurs
  };
  const fontSize = () => { const m = /(\d+(?:\.\d+)?)px/.exec(st.font); return m ? Number(m[1]) : 8; };
  for (const k of Object.keys(st)) Object.defineProperty(ctx, k, { get: () => st[k], set: (v) => { st[k] = v; } });
  return ctx;
}

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'build', 'assets.json'), 'utf8'));
const assets = {};
for (const [k, v] of Object.entries(raw)) assets[k] = { naturalWidth: v.w, naturalHeight: v.h, width: v.w, height: v.h, data: v.data };
const api = { assets, audio: { sfx() {}, play() {}, stop() {} }, particles: { burst() {}, clear() {} }, fired: new Set(), still: true };
const tl = SX.timeline(SX.scenes);
const [out, ...times] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
for (const t of times.map(Number)) {
  const buf = new Uint8ClampedArray(OW * OH * 3), m = tl.at(t);
  SX.facesDrawn = 0;
  m.scene.draw(makeCtx(buf), m.local, api);
  const file = path.join(out, `t${t.toFixed(2)}.ppm`);
  fs.writeFileSync(file, Buffer.concat([Buffer.from(`P6 ${OW} ${OH} 255\n`), Buffer.from(buf)]));
  console.log(file, m.scene.id, 'faces=' + (SX.facesDrawn || 0));
}
