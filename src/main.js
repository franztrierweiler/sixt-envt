// Boucle principale : écran titre (rien ne démarre sans un toucher), film, écran de fin.
(function (SX) {
  const W = SX.W, H = SX.H;
  const cv = document.getElementById('c');
  const g = cv.getContext('2d');
  const SC = cv.width / W;
  const params = new URLSearchParams(location.search);
  const still = params.has('t') ? Number(params.get('t')) : null; // ?t=12.5 : image figée à cet instant (captures)

  const audio = new SX.Audio();
  const particles = new SX.Particles(300);
  const api = { audio, particles, assets: {}, fired: new Set(), still: false };
  const tl = SX.timeline(SX.scenes);
  const st = { mode: 'loading', t: 0, titleT: 0 };

  function fit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    let s = Math.min(vw / W, vh / H);
    if (s >= 2) s = Math.floor(s * 4) / 4;
    cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
    cv.style.left = (vw - W * s) / 2 + 'px'; cv.style.top = (vh - H * s) / 2 + 'px';
    document.getElementById('hint').style.display = vh > vw * 1.2 ? 'block' : 'none';
  }
  window.addEventListener('resize', fit);
  fit();

  const BTN = { x: W / 2 - 40, y: 118, w: 80, h: 18 };
  function drawButton(label, t) {
    const pulse = Math.floor(t * 2) % 2;
    g.fillStyle = '#000000aa'; g.fillRect(BTN.x - 2, BTN.y - 2, BTN.w + 4, BTN.h + 4);
    g.fillStyle = pulse ? '#ffd34e' : '#ffe27a'; g.fillRect(BTN.x, BTN.y, BTN.w, BTN.h);
    g.fillStyle = '#1a1423'; g.beginPath(); g.moveTo(BTN.x + 10, BTN.y + 4); g.lineTo(BTN.x + 10, BTN.y + 14); g.lineTo(BTN.x + 18, BTN.y + 9); g.closePath(); g.fill();
    SX.text(g, label, BTN.x + 22, BTN.y + 6, { color: '#1a1423' });
  }
  const inBtn = (x, y) => x >= BTN.x && x <= BTN.x + BTN.w && y >= BTN.y && y <= BTN.y + BTN.h;

  function drawTitle(t) {
    g.fillStyle = '#14122a'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { g.fillStyle = (Math.floor(t * 3 + i) % 7) ? '#3a3560' : '#ffffff'; g.fillRect(Math.round(SX.hash(i) * W), Math.round(SX.hash(i + 60) * H), 1, 1); }
    SX.text(g, SX.copy.titre, W / 2, 26, { scale: 4, align: 'center', color: '#ffd34e', shadow: '#7a3b9a' });
    SX.text(g, SX.copy.sousTitre, W / 2, 68, { align: 'center', color: '#ffffff' });
    SX.drawPaw(g, W / 2, 92, 1, '#7fd6ff');
    SX.drawCat(g, 'bridget', 40, 150, t, { scale: 2 });
    SX.drawCat(g, 'bebe', 258, 150, t, { flip: true, scale: 2 });
    drawButton(SX.copy.lancer, t);
    SX.text(g, SX.copy.son, W / 2, 158, { align: 'center', color: '#8c86a8' });
  }

  function start() {
    audio.unlock(); audio.sfx('power'); audio.play('film');
    particles.clear(); api.fired = new Set();
    st.mode = 'play'; st.t = 0;
  }

  function step(dt) {
    dt = SX.clampDt(dt);
    particles.update(dt);
    if (st.mode === 'title') { st.titleT += dt; return; }
    if (st.mode !== 'play') return;
    st.t += dt;
    if (st.t >= tl.total) { st.mode = 'end'; audio.stop(); audio.play('titre'); }
  }

  let vignette = null;
  function draw() {
    g.setTransform(SC, 0, 0, SC, 0, 0);
    g.imageSmoothingEnabled = false;
    if (st.mode === 'loading') { g.fillStyle = '#14122a'; g.fillRect(0, 0, W, H); return; }
    if (st.mode === 'title') { drawTitle(st.titleT); particles.draw(g); return; }
    const m = tl.at(Math.min(st.t, tl.total));
    m.scene.draw(g, m.local, api);
    if (!vignette) { vignette = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,0,0.35)'); }
    g.fillStyle = vignette; g.fillRect(0, 0, W, H);
    particles.draw(g);
    if (st.mode === 'end') drawButton(SX.copy.rejouer, performance.now() / 1000);
  }

  function toLogical(e) {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  }
  function tap(x, y) {
    if (st.mode === 'title') { start(); return; } // tout l'écran titre lance le film
    if (st.mode === 'end' && inBtn(x, y)) { audio.stop(); start(); return; }
    particles.burst(x, y, 10, { colors: ['#ffd34e', '#ff9fb8', '#7fd6ff'] }); audio.sfx('meow');
  }
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const [x, y] = toLogical(e); tap(x, y); });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && (st.mode === 'title' || st.mode === 'end')) { e.preventDefault(); start(); } });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); else { audio.resume(); last = performance.now(); } });

  let last = performance.now();
  function loop(now) { step((now - last) / 1000); last = now; draw(); requestAnimationFrame(loop); }

  // Chargement des images pixelisées avant tout rendu.
  const keys = ['portrait', 'oraux', 'tp', 'nash'];
  let pending = keys.length;
  for (const k of keys) {
    const im = new Image();
    im.onload = im.onerror = () => { if (--pending === 0) ready(); };
    im.src = 'assets/' + k + '.png';
    api.assets[k] = im;
  }
  function ready() {
    if (still !== null) { // image figée, sans son
      api.still = true;
      if (still <= 0) { st.mode = 'title'; st.titleT = 1; } else { st.mode = 'play'; st.t = Math.min(still, tl.total); }
      draw(); document.title = 'ready'; return;
    }
    st.mode = 'title';
    requestAnimationFrame(loop);
  }
})(globalThis.SX);
