// Boucle principale : écran de lancement (affiche du film en HTML, #affiche, sur le fond animé de lancement.js ; le clic
// ou une touche démarre l'image et le son ensemble, les navigateurs refusant le son avant un geste), film, écran de fin.
// Bandeau de secours si le son reste bloqué.
(function (SX) {
  const W = SX.W, H = SX.H;
  const cv = document.getElementById('c');
  const g = cv.getContext('2d');
  const params = new URLSearchParams(location.search);
  const still = params.has('t') ? Number(params.get('t')) : null; // ?t=12.5 : image figée à cet instant (captures)

  const audio = new SX.Audio();
  const particles = new SX.Particles(300);
  const api = { audio, particles, assets: {}, fired: new Set(), still: false };
  const tl = SX.timeline(SX.scenes);
  const st = { mode: 'loading', t: 0, titleT: 0, waitT0: 0 };
  const affiche = document.getElementById('affiche'), lancer = document.getElementById('lancer');
  for (const el of affiche.querySelectorAll('[data-copy]')) el.textContent = SX.copy[el.dataset.copy]; // textes de copy.js

  function fit() {
    const vw = window.innerWidth, vh = window.innerHeight, f = SX.fit(vw, vh, window.devicePixelRatio || 1);
    if (cv.width !== f.cw || cv.height !== f.ch) { cv.width = f.cw; cv.height = f.ch; vignette = null; if (st.mode !== 'play') draw(); }
    cv.style.width = f.cssW + 'px'; cv.style.height = f.cssH + 'px';
    cv.style.left = f.left + 'px'; cv.style.top = f.top + 'px';
    Object.assign(affiche.style, { left: f.left + 'px', top: f.top + 'px', width: f.cssW + 'px', height: f.cssH + 'px', fontSize: f.cssW / 100 + 'px' }); // l'affiche suit le canevas 16:9
    document.getElementById('hint').style.display = vh > vw * 1.2 ? 'block' : 'none';
  }
  let vignette = null;
  window.addEventListener('resize', fit);

  const BTN = SX.REPLAY_BTN;
  function drawButton(label, t, B = BTN) {
    const pulse = Math.floor(t * 2) % 2;
    g.fillStyle = '#000000aa'; g.fillRect(B.x - 2, B.y - 2, B.w + 4, B.h + 4);
    g.fillStyle = pulse ? '#ffd34e' : '#ffe27a'; g.fillRect(B.x, B.y, B.w, B.h);
    g.fillStyle = '#1a1423'; g.beginPath(); g.moveTo(B.x + 10, B.y + 4); g.lineTo(B.x + 10, B.y + 14); g.lineTo(B.x + 18, B.y + 9); g.closePath(); g.fill();
    SX.text(g, label, B.x + 22, B.y + 6, { color: '#1a1423' });
  }
  const inBtn = (x, y) => x >= BTN.x && x <= BTN.x + BTN.w && y >= BTN.y && y <= BTN.y + BTN.h;
  // Écran de lancement : fond animé sur le canevas ; titre et bouton « Démarrer le film » en HTML (#affiche).
  function drawLaunch(t) { SX.lancement.draw(g, t); }
  function showLaunch() {
    st.mode = 'wait'; st.waitT0 = performance.now() / 1000;
    affiche.hidden = false;
    lancer.focus({ preventScroll: true }); // Entrée ou Espace au clavier
  }
  function launch() {
    if (st.mode !== 'wait') return;
    affiche.classList.add('parti'); setTimeout(() => { affiche.hidden = true; }, 700); // fondu de sortie
    st.mode = 'play'; enableSound(); start(); music();
  }
  const MODIF = ['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'CapsLock'];

  // Bandeau qui invite à toucher l'écran pour avoir le son (les navigateurs l'exigent).
  function drawSoundBanner(t) {
    const a = 0.75 + 0.25 * Math.sin(t * 4);
    g.fillStyle = `rgba(0,0,0,${0.55 * a})`; g.fillRect(W / 2 - 62, H - 22, 124, 14);
    SX.text(g, SX.copy.son, W / 2, H - 20, { align: 'center', color: `rgba(255,255,255,${a})` });
  }

  let sound = false, track = null;
  function enableSound() { // geste : (re)tente de débloquer le son ; il ne compte qu'une fois le contexte en marche
    if (sound) return;
    audio.unlock(); track = null;
  }
  function music() { // change de piste quand le plan en change
    if (!sound && SX.audioRunning(audio)) sound = true;
    if (!sound || st.mode !== 'play') return;
    const m = tl.at(Math.min(st.t, tl.total)), id = SX.musicFor ? SX.musicFor(m.scene.id, m.local) : 'ouverture';
    if (id !== track) { track = id; if (id) audio.play(id); else audio.stop(); }
  }
  function start() {
    SX.resetRun(api); track = null;
    st.mode = 'play'; st.t = params.has('scene') ? SX.sceneStart(SX.scenes, params.get('scene')) : 0;
  }

  function step(dt) {
    dt = SX.clampDt(dt);
    particles.update(dt);
    if (st.mode !== 'play') return;
    st.t += dt; music();
    if (st.t >= tl.total) { st.mode = 'end'; audio.stop(); audio.play('titre'); }
  }

  function draw() {
    const SC = cv.width / W;
    g.setTransform(SC, 0, 0, SC, 0, 0);
    g.imageSmoothingEnabled = true;
    if (st.mode === 'loading') { g.fillStyle = '#14122a'; g.fillRect(0, 0, W, H); return; }
    if (st.mode === 'wait') { drawLaunch(performance.now() / 1000 - st.waitT0); return; }
    const m = tl.at(Math.min(st.t, tl.total));
    m.scene.draw(g, m.local, api);
    if (!vignette) { vignette = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,0,0.35)'); }
    g.fillStyle = vignette; g.fillRect(0, 0, W, H);
    particles.draw(g);
    if (st.mode === 'end') drawButton(SX.copy.rejouer, performance.now() / 1000);
    if (!sound && st.mode === 'play' && !api.still) drawSoundBanner(st.t);
  }

  function toLogical(e) {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  }
  function tap(x, y) {
    if (st.mode === 'wait') { launch(); return; } // tout l'écran lance le film
    if (!sound) { enableSound(); music(); if (!(st.mode === 'end' && inBtn(x, y))) return; } // premier geste : le son
    if (st.mode === 'end' && inBtn(x, y)) { audio.stop(); start(); return; }
    particles.burst(x, y, 10, { colors: ['#ffd34e', '#ff9fb8', '#7fd6ff'] }); audio.sfx('meow');
  }
  document.addEventListener('pointerdown', (e) => { e.preventDefault(); const [x, y] = toLogical(e); tap(x, y); }); // toute la page, bandes noires comprises
  document.addEventListener('keydown', (e) => { if (st.mode === 'wait') { if (MODIF.includes(e.key)) return; e.preventDefault(); launch(); return; } if (!sound) enableSound(); if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (!sound) { enableSound(); music(); } else if (st.mode === 'end') { audio.stop(); start(); } });
  lancer.addEventListener('click', () => { enableSound(); launch(); }); // lecteurs d'écran : clic sans pointeur
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  for (const ev of ['touchend', 'click']) document.addEventListener(ev, () => { if (!sound) enableSound(); }); // iOS ne compte que ces gestes comme activation
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); else { audio.resume(); last = performance.now(); } });

  fit();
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
      st.mode = 'play'; st.t = Math.min(Math.max(0, still), tl.total);
      draw(); document.title = 'ready'; return;
    }
    if (SX.autoStart) start(); else showLaunch(); // écran de lancement : le clic ou une touche démarre l'image et le son
    requestAnimationFrame(loop);
  }
})(globalThis.SX);
