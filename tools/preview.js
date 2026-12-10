// Rendu d'images fixes sans navigateur : un canevas logiciel minimal (320×180) qui écrit des PPM.
// Usage : node tools/preview.js <dossier de sortie> <t1> <t2> ...   (t = 0 : écran titre non géré, scènes seulement)
// Les images pixelisées sont lues dans build/assets.json (écrit par tools/preview_assets.py).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
globalThis.SX = {};
for (const f of ['core', 'pixel', 'copy', 'audio', 'sprites', 'scenes']) require(path.join(ROOT, 'src', f + '.js'));
const W = SX.W, H = SX.H;

function parseColor(c) {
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
  const st = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, lineWidth: 1 }, stack = [];
  let pathPts = [], sub = [];
  const plot = (x, y, col, a) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H || !col) return;
    const al = col[3] * a * st.globalAlpha, i = (y * W + x) * 3;
    for (let k = 0; k < 3; k++) buf[i + k] = Math.round(buf[i + k] * (1 - al) + col[k] * al);
  };
  const ctx = {
    get fillStyle() { return st.fillStyle; }, set fillStyle(v) { st.fillStyle = v; },
    get strokeStyle() { return st.strokeStyle; }, set strokeStyle(v) { st.strokeStyle = v; },
    get globalAlpha() { return st.globalAlpha; }, set globalAlpha(v) { st.globalAlpha = v; },
    lineWidth: 1, imageSmoothingEnabled: false,
    save() { stack.push({ ...st }); }, restore() { Object.assign(st, stack.pop()); },
    setTransform() {}, translate() {}, scale() {},
    fillRect(x, y, w, h) {
      const col = parseColor(st.fillStyle);
      for (let yy = Math.round(y); yy < Math.round(y + h); yy++) for (let xx = Math.round(x); xx < Math.round(x + w); xx++) plot(xx, yy, col, 1);
    },
    strokeRect(x, y, w, h) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.stroke(); },
    beginPath() { pathPts = []; sub = []; },
    moveTo(x, y) { if (sub.length) pathPts.push(sub); sub = [[x, y]]; },
    lineTo(x, y) { sub.push([x, y]); },
    quadraticCurveTo(cx, cy, x, y) {
      const [x0, y0] = sub[sub.length - 1];
      for (let k = 1; k <= 12; k++) { const u = k / 12; sub.push([(1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y]); }
    },
    closePath() { if (sub.length) sub.push(sub[0]); },
    fill() {
      const polys = pathPts.concat(sub.length ? [sub] : []), col = parseColor(st.fillStyle);
      for (let y = 0; y < H; y++) {
        const xs = [];
        for (const p of polys) for (let i = 0; i < p.length; i++) {
          const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
          if ((y0 <= y + 0.5) !== (y1 <= y + 0.5)) xs.push(x0 + (y + 0.5 - y0) / (y1 - y0) * (x1 - x0));
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) plot(x, y, col, 1);
      }
    },
    stroke() {
      const col = parseColor(st.strokeStyle);
      for (const p of pathPts.concat(sub.length ? [sub] : [])) for (let i = 0; i + 1 < p.length; i++) {
        const [x0, y0] = p[i], [x1, y1] = p[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
        for (let k = 0; k <= n; k++) plot(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, col, 1);
      }
    },
    drawImage(im, x, y, w, h) {
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
        const sx = Math.floor(xx * im.naturalWidth / w), sy = Math.floor(yy * im.naturalHeight / h), i = (sy * im.naturalWidth + sx) * 3;
        plot(x + xx, y + yy, [im.data[i], im.data[i + 1], im.data[i + 2], 1], 1);
      }
    },
    createRadialGradient() { return { addColorStop() {} }; },
  };
  return ctx;
}

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'build', 'assets.json'), 'utf8'));
const assets = {};
for (const [k, v] of Object.entries(raw)) assets[k] = { naturalWidth: v.w, naturalHeight: v.h, width: v.w / 2, height: v.h / 2, data: v.data };
const api = { assets, audio: { sfx() {}, play() {}, stop() {} }, particles: { burst() {} }, fired: new Set(), still: true };
const tl = SX.timeline(SX.scenes);
const [out, ...times] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
for (const t of times.map(Number)) {
  const buf = new Uint8ClampedArray(W * H * 3), m = tl.at(t);
  m.scene.draw(makeCtx(buf), m.local, api);
  const file = path.join(out, `t${t.toFixed(2)}.ppm`);
  fs.writeFileSync(file, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), Buffer.from(buf)]));
  console.log(file, m.scene.id);
}
