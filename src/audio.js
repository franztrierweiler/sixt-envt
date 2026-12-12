// Son : musiques originales (ouverture orchestrale, pistes rythmées) et bruitages synthétisés (Web Audio API).
globalThis.SX = globalThis.SX || {};
(function (SX) {
  const SEMI = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  SX.noteFreq = (name) => {
    if (name === '-') return 0;
    const m = /^([A-G])(#|b)?(\d)$/.exec(name);
    if (!m) throw new Error('note inconnue : ' + name);
    const n = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12;
    return 440 * Math.pow(2, n / 12);
  };
  SX.parseSeq = (str) => str.trim().split(/\s+/).map((tok) => {
    const [n, b] = tok.split(':');
    return { f: SX.noteFreq(n), beats: b ? Number(b) : 1 };
  });

  // Compositions originales.
  SX.tracks = {
    // Ouverture, comme au cinéma : ré majeur, I–vi–IV–V. Piano en arpèges, cordes tenues, contrebasse,
    // et le thème au célesta à partir de la 5e mesure.
    // Ouverture (métro, toits, Janson à l'aube) : inquiétante. Pédale très grave, accord de cordes dissonant
    // (ré, la bémol : triton ; mi bémol contre ré : seconde mineure) qui glisse d'un demi-ton, battement de cœur
    // au piano grave, boîte à musique désaccordée au célesta. Ré mineur, 60 BPM, cycle de 16 temps.
    ouverture: {
      bpm: 60,
      voices: [
        { inst: 'bass', vol: 0.34, seq: 'D1:8 Eb1:8' },
        { inst: 'strings', vol: 0.06, seq: 'D3:8 D3:8' },
        { inst: 'strings', vol: 0.06, seq: 'Ab3:8 A3:8' },
        { inst: 'strings', vol: 0.05, seq: 'Eb4:8 D4:4 C#4:4' },
        { inst: 'piano', vol: 0.18, seq: 'D2:.5 Eb2:.5 -:3 D2:.5 Eb2:.5 -:3 D2:.5 Eb2:.5 -:1 D2:.5 Eb2:.5 -:1 D2:.5 D2:.5 Eb2:.5 -:2.5' },
        { inst: 'celesta', vol: 0.09, seq: '-:4 A5:1.5 Ab5:.5 F5:2 -:2 D5:1 Eb5:1 C#5:2 -:2' },
      ],
    },
    // Rentrée : Sixtine devant la porte de Janson, la gravité du moment. Orgue grave en cluster (ré, la bémol, do
    // dièse : triton et seconde mineure), pédale de contrebasse, timbales en battement de cœur qui s'accélère, cordes
    // aiguës dissonantes, boîte à musique qui descend chromatiquement. Ré mineur, 72 BPM, cycle de 8 temps.
    gravite: {
      bpm: 72,
      voices: [
        { inst: 'bass', vol: 0.34, seq: 'D1:8' },
        { inst: 'orgue', vol: 0.07, seq: 'D2:8' },
        { inst: 'orgue', vol: 0.06, seq: 'Ab2:4 G2:4' },
        { inst: 'orgue', vol: 0.05, seq: 'D3:4 C#3:4' },
        { inst: 'strings', vol: 0.035, seq: 'Eb5:4 D5:4' },
        { inst: 'timbale', vol: 0.5, seq: 'D2:.25 -:.25 D2:.25 -:1.25 D2:.25 -:.25 D2:.25 -:1.25 D2:.25 -:.25 D2:.25 -:.75 D2:.25 -:.25 D2:.25 -:.75 -:1' },
        { inst: 'celesta', vol: 0.07, seq: '-:3 A5:.5 Ab5:.5 -:2 G5:.5 F#5:1.5' },
      ],
    },
    // Sup : piano doux et cordes, fa majeur, I–vi–IV–V.
    doux: {
      bpm: 84,
      voices: [
        { inst: 'piano', vol: 0.15, seq: 'F4:.5 A4:.5 C5:.5 A4:.5 F4:.5 A4:.5 C5:.5 A4:.5 D4:.5 F4:.5 A4:.5 F4:.5 D4:.5 F4:.5 A4:.5 F4:.5 '
          + 'Bb3:.5 D4:.5 F4:.5 D4:.5 Bb3:.5 D4:.5 F4:.5 D4:.5 C4:.5 E4:.5 G4:.5 E4:.5 C4:.5 E4:.5 G4:.5 E4:.5' },
        { inst: 'strings', vol: 0.06, seq: 'A4:4 A4:4 F4:4 G4:4' },
        { inst: 'bass', vol: 0.25, seq: 'F2:4 D2:4 Bb1:4 C2:4' },
        { inst: 'celesta', vol: 0.1, seq: 'C6:2 A5:1 F5:1 D6:2 C6:2 Bb5:2 A5:1 G5:1 G5:3 -:1' },
      ],
    },
    // Spé : rock, batterie pleine, mi mineur.
    rock: {
      bpm: 128, wave: 'sawtooth',
      lead: 'E5:.5 E5:.5 G5 A5:.5 B5:1.5 A5:.5 G5:.5 E5 D5:.5 E5:1.5 -:1 G5:.5 G5:.5 A5 B5:.5 D6:1.5 B5:.5 A5:.5 G5 A5:.5 B5:1.5 -:1',
      bass: 'E2:.5 E2:.5 E3:.5 E2:.5 E2:.5 E2:.5 D3:.5 E2:.5 C2:.5 C2:.5 C3:.5 C2:.5 D2:.5 D2:.5 D3:.5 D2:.5',
      drums: 'k-h-s-hkk-hks-h-',
    },
    // 5/2 : électro qui accélère de 110 à 140 BPM, basse en octaves, charleston à chaque croche ; la mineur.
    // Des chats DJ à la 5/2 : disco-funk électronique (originale), dans l'esprit de l'album Random Access Memories :
    // grosse caisse à chaque temps, claps sur 2 et 4, basse disco en octaves, guitare funk en accords piqués à la
    // double croche, mélodie de voix robotisée (scie filtrée). Grille Rém7 – Sol7 – Do7M – Lam7 ; le filtre s'ouvre,
    // la grosse caisse fait pomper le reste. Tempo de 116 à 124.
    electro: {
      bpm: 116, bpmEnd: 156, span: 43, wave: 'sawtooth', filter: { from: 600, to: 6000, time: 14 }, pump: 0.4,
      lead: 'A4:1.5 C5:.5 D5:1 F5:1 E5:2 D5:1 B4:1 C5:1.5 E5:.5 G5:2 E5:1 D5:.5 C5:.5 A4:2',
      bass: 'D2:.5 D3:.5 D2:.5 D3:.5 D2:.5 D3:.5 D2:.5 D3:.5 G1:.5 G2:.5 G1:.5 G2:.5 G1:.5 G2:.5 G1:.5 G2:.5 '
        + 'C2:.5 C3:.5 C2:.5 C3:.5 C2:.5 C3:.5 C2:.5 C3:.5 A1:.5 A2:.5 A1:.5 A2:.5 A1:.5 B1:.5 C2:.5 C#2:.5',
      chops: [['F4', 'F4', 'E4', 'E4'], ['A4', 'B4', 'G4', 'G4'], ['C5', 'D5', 'B4', 'C5']]
        .map((v) => v.map((n) => `${n}:.25 -:.25 ${n}:.25 -:.25 -:.25 ${n}:.25 -:.25 ${n}:.25 `.repeat(2)).join('').trim()),
      gateChops: 0.35,
      drums: 'khchkhch',
    },
    // Toulouse, l'ENVT et la fin : lumineux, sol majeur, cordes et célesta.
    lumiere: {
      bpm: 92,
      voices: [
        { inst: 'piano', vol: 0.14, seq: 'G4:.5 B4:.5 D5:.5 G5:.5 D5:.5 B4:.5 E4:.5 G4:.5 B4:.5 E5:.5 B4:.5 G4:.5 C4:.5 E4:.5 G4:.5 C5:.5 G4:.5 E4:.5 D4:.5 F#4:.5 A4:.5 D5:.5 A4:.5 F#4:.5' },
        { inst: 'strings', vol: 0.07, seq: 'B4:3 B4:3 G4:3 A4:3' },
        { inst: 'strings', vol: 0.06, seq: 'D4:3 E4:3 E4:3 F#4:3' },
        { inst: 'bass', vol: 0.28, seq: 'G2:3 E2:3 C2:3 D2:3' },
        { inst: 'celesta', vol: 0.12, seq: 'D6:1.5 B5:1.5 G5:1.5 E6:1.5 D6:3 C6:1.5 B5:1.5 A5:3' },
      ],
    },
    // L'A350 posé, vu de face (3,4 s) : sérénité, fin d'une épreuve, début d'une aventure. Sol majeur, 66 BPM : contrebasse
    // très grave, nappe de cordes en quinte ouverte dont la quarte suspendue (do) se résout sur la tierce (si) à la
    // deuxième seconde, et le célesta qui monte lentement (ré, sol, si, ré aigu) vers l'aventure.
    serenite: {
      bpm: 66,
      voices: [
        { inst: 'bass', vol: 0.26, seq: 'G1:8' },
        { inst: 'piano', vol: 0.1, seq: 'G2:8' },
        { inst: 'strings', vol: 0.05, seq: 'D3:8' },
        { inst: 'strings', vol: 0.05, seq: 'G3:8' },
        { inst: 'strings', vol: 0.06, seq: 'C4:1 B3:7' },
        { inst: 'strings', vol: 0.04, seq: 'D5:8' },
        { inst: 'celesta', vol: 0.1, seq: 'D5:.5 G5:.5 B5:1 D6:.8 B5:.4 D6:.8 -:4' }, // si et ré aigus sur les deux appels de phare
      ],
    },
    titre: { bpm: 96, wave: 'triangle', lead: 'E5 G5 C6:2 B5 G5 A5:2 F5 A5 G5 E5 D5:4 E5 G5 C6:2 D6 C6 B5:2 G5 A5 B5 D6 C6:4', bass: 'C3:4 A2:4 F2:4 G2:4', drums: 'k---h---' },
    film: {
      bpm: 132, wave: 'square',
      lead: 'C5:.5 E5:.5 G5:.5 C6:.5 B5 G5 A5:.5 G5:.5 E5 C5:2 D5:.5 F5:.5 A5:.5 D6:.5 C6 A5 B5:.5 A5:.5 G5 -:2 '
        + 'E5:.5 G5:.5 C6:.5 E6:.5 D6 C6 A5:.5 C6:.5 B5 G5:2 F5:.5 A5:.5 G5:.5 E5:.5 D5 B4 C5:3 -',
      bass: 'C3:.5 C4:.5 C3:.5 C4:.5 A2:.5 A3:.5 A2:.5 A3:.5 F2:.5 F3:.5 F2:.5 F3:.5 G2:.5 G3:.5 G2:.5 G3:.5',
      drums: 'k-h-s-hkk-h-s-h-',
    },
  };

  // Piste de chaque plan (null : silence).
  const MUSIC = { quai: 'ouverture', portes: 'ouverture', toits: 'ouverture', janson: 'ouverture', courSup: 'doux', chambreSup: 'doux',
    rentree24: 'rock', integrale32: 'rock', speNuit: 'rock', agro: 'rock', travail: 'rock', integrale: 'rock', matrice: 'electro', chambre: 'rock', chambre52: 'electro',
    rentree25: 'electro', integrale52: 'electro', veto: 'electro', carte: 'electro', a350: 'serenite' };
  // À la rentrée 2024, les 4 premières secondes (Sixtine seule devant la porte) sont graves et inquiétantes. Après les
  // chats DJ, la techno ne s'arrête plus (une seule piste, qui accélère) : la rentrée 2025 garde seulement l'orage.
  SX.RENTREE_GRAVE = 4;
  SX.musicFor = (id, local) => (/^rentree/.test(id) && MUSIC[id] !== 'electro' && local !== undefined && local < SX.RENTREE_GRAVE ? 'gravite' : id in MUSIC ? MUSIC[id] : 'lumiere');
  // Tempo à `elapsed` s du début de la piste : linéaire de bpm à bpmEnd sur `span` s (constant sans bpmEnd).
  SX.bpmAt = (tr, elapsed, span) => (tr.bpmEnd ? tr.bpm + (tr.bpmEnd - tr.bpm) * Math.max(0, Math.min(1, elapsed / span)) : tr.bpm);

  // Riff du chat guitariste (résultats de véto), composition originale façon French house : guitare saturée en ré
  // dorien, notes étouffées (palm mute, « x ») et ouvertes (« o »), une mesure répétée puis variée, et un accord final
  // tenu ; basse à contretemps, grosse caisse à chaque temps, claps sur 2 et 4, charleston à contretemps.
  // 16 temps, au tempo de la piste électro (env. 146 BPM : 6,6 s).
  SX.RIFF_DAFT = {
    beats: 16,
    guitar: [
      'D3:.25 D3:.25 -:.25 D3:.25 F3:.25 -:.25 G3:.25 -:.25 D3:.25 D3:.25 -:.25 C4:.25 -:.25 A3:.25 G3:.25 F3:.25',
      'D3:.25 D3:.25 -:.25 D3:.25 F3:.25 -:.25 G3:.25 -:.25 A3:.25 -:.25 C4:.25 -:.25 D4:.25 C4:.25 A3:.25 G3:.25',
      'D3:.25 D3:.25 -:.25 D3:.25 F3:.25 -:.25 G3:.25 -:.25 D4:.25 -:.25 C4:.25 A3:.25 -:.25 G3:.25 F3:.25 E3:.25',
      'D3:.25 D3:.25 -:.25 D3:.25 F3:.25 -:.25 G3:.25 A3:.25 D4:2',
    ].join(' '),
    mute: 'xx.xo.o.xx.o.ooo' + 'xx.xo.o.o.o.oooo' + 'xx.xo.o.o.oo.ooo' + 'xx.xo.ooo',
    bass: '-:.5 D2:.5 '.repeat(12) + '-:.5 F2:.5 -:.5 G2:.5 D2:2',
    drums: 'khchkhch'.repeat(4), // une croche par lettre : k grosse caisse, c grosse caisse et clap, h charleston
    final: 14, // temps de l'accord final (cymbale)
  };
  // Événements du riff à `bpm` : { kind: 'guitar' | 'bass' | 'kick' | 'clap' | 'hat' | 'crash', t, dur, f, mute }, t en s.
  SX.daftRiffEvents = (bpm) => {
    const R = SX.RIFF_DAFT, b = 60 / bpm, out = [];
    let t = 0, i = 0;
    for (const n of SX.parseSeq(R.guitar)) {
      const m = R.mute[i++];
      if (n.f) out.push({ kind: 'guitar', t: t * b, f: n.f, mute: m === 'x', dur: m === 'x' ? 0.09 * b : n.beats * b * (n.beats > 1 ? 1 : 0.8) });
      t += n.beats;
    }
    t = 0;
    for (const n of SX.parseSeq(R.bass)) { if (n.f) out.push({ kind: 'bass', t: t * b, f: n.f, dur: n.beats * b * 0.8 }); t += n.beats; }
    [...R.drums].forEach((ch, k) => {
      const at = k * b / 2;
      if (ch === 'k' || ch === 'c') out.push({ kind: 'kick', t: at, dur: 0.16 });
      if (ch === 'c') out.push({ kind: 'clap', t: at, dur: 0.1 });
      if (ch === 'h') out.push({ kind: 'hat', t: at, dur: 0.05 });
    });
    out.push({ kind: 'crash', t: R.final * b, dur: 1.0 });
    return out.sort((x, y) => x.t - y.t);
  };
  SX.daftRiffDuree = (bpm) => SX.RIFF_DAFT.beats * 60 / bpm;

  class Audio {
    constructor() { this.ctx = null; this.timer = null; this.last = {}; }
    unlock() {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return;
      if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = 'playback'; // iOS : son malgré le mode silencieux
      if (!this.ctx) {
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = 0.3; this.master.connect(this.ctx.destination);
        this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.master);
        // réverbération de salle (réponse impulsionnelle synthétique) : donne l'ampleur d'une musique de film
        const rate = this.ctx.sampleRate, n = Math.floor(rate * 2.8), ir = this.ctx.createBuffer(2, n, rate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
        this.reverb = this.ctx.createConvolver(); this.reverb.buffer = ir;
        this.wet = this.ctx.createGain(); this.wet.gain.value = 0.45;
        this.musicBus.connect(this.reverb); this.reverb.connect(this.wet); this.wet.connect(this.master);
        const len = this.ctx.sampleRate;
        this.noise = this.ctx.createBuffer(1, len, len);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state !== 'running') { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    }
    suspend() { if (this.ctx) this.ctx.suspend(); }
    resume() { if (this.ctx) { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); } }

    _tone(type, f0, f1, t, dur, vol = 0.5, out = this.master) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur + 0.02);
    }
    // Instruments de l'ouverture : enveloppes douces, timbres filtrés.
    _inst(inst, f, t, dur, vol, out) {
      const c = this.ctx, g = c.createGain(), oscs = [];
      const osc = (type, fr, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = fr; o.detune.value = det; oscs.push(o); return o; };
      let end = t + dur;
      if (inst === 'strings') { // ensemble de cordes : scies désaccordées, passe-bas, attaque et relâchement lents
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.connect(g);
        for (const d of [-7, 0, 7]) osc('sawtooth', f, d).connect(lp);
        end = t + dur + 0.8;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.5, dur / 2));
        g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0.0001, end);
      } else if (inst === 'piano') { // piano : fondamentale et harmoniques, attaque franche, longue extinction
        const h = c.createGain(); h.gain.value = 0.25; h.connect(g);
        osc('sine', f).connect(g); osc('triangle', 2 * f).connect(h); osc('sine', 3 * f).connect(h);
        end = t + Math.max(1.6, dur * 2);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, end);
      } else if (inst === 'orgue') { // orgue : fondamentale, octave et quinte, attaque lente, souffle continu
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g);
        osc('square', f).connect(lp); osc('sine', 2 * f, 4).connect(lp); osc('sine', 3 * f, -3).connect(lp);
        end = t + dur + 0.6;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.4);
        g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0.0001, end);
      } else if (inst === 'timbale') { // timbale : sinus grave qui retombe, frappe sourde
        const o = osc('sine', f * 1.5); o.frequency.exponentialRampToValueAtTime(f, t + 0.08); o.connect(g);
        end = t + 0.7;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, end);
      } else if (inst === 'celesta') { // célesta : timbre de cloche douce
        const h = c.createGain(); h.gain.value = 0.18; h.connect(g);
        osc('sine', f).connect(g); osc('sine', 4 * f).connect(h);
        end = t + Math.max(1.2, dur * 1.5);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, end);
      } else { // contrebasse : sinus grave, attaque arrondie
        osc('sine', f).connect(g); osc('triangle', f, 3).connect(g);
        end = t + dur + 0.4;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.15);
        g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0.0001, end);
      }
      g.connect(out);
      for (const o of oscs) { o.start(t); o.stop(end + 0.05); }
    }
    _noise(t, dur, vol = 0.4, freq = 4000, out = this.master) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f); f.connect(g); g.connect(out);
      s.start(t); s.stop(t + dur + 0.02);
    }
    _arp(notes, t, step, type = 'square', vol = 0.3) {
      notes.forEach((n, i) => this._tone(type, SX.noteFreq(n), SX.noteFreq(n), t + i * step, step * 1.2, vol));
    }
    // Riff French house du chat guitariste : scies désaccordées en accords de puissance → saturation (waveshaper) →
    // baffle (passe-bas fixe) → filtre résonant qui s'ouvre à chaque temps (effet « filtre » / talk-box) → gain qui pompe
    // sur la grosse caisse. La musique du plan baisse pendant le riff, puis revient en fondu.
    _daftRiff(t, bpm) {
      const c = this.ctx, b = 60 / bpm, R = SX.RIFF_DAFT, dur = SX.daftRiffDuree(bpm);
      if (!this.disto) {
        const n = 2048, curve = new Float32Array(n);
        for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curve[i] = Math.tanh(6 * x) / Math.tanh(6); }
        this.disto = curve;
      }
      const drive = c.createGain(), shaper = c.createWaveShaper(), cab = c.createBiquadFilter(), wah = c.createBiquadFilter(), out = c.createGain();
      drive.gain.value = 3.5; shaper.curve = this.disto; shaper.oversample = '4x';
      cab.type = 'lowpass'; cab.frequency.value = 4800; cab.Q.value = 0.7;
      wah.type = 'lowpass'; wah.Q.value = 9;
      out.gain.value = 0.16;
      drive.connect(shaper); shaper.connect(cab); cab.connect(wah); wah.connect(out); out.connect(this.master);
      const bassLp = c.createBiquadFilter(); bassLp.type = 'lowpass'; bassLp.frequency.value = 480; bassLp.connect(this.master);
      // filtre : s'ouvre un peu plus à chaque mesure, retombe à chaque temps ; grand balayage sur l'accord final
      for (let k = 0; k < R.final; k++) {
        const hi = 900 + 3200 * Math.min(1, k / 8), at = t + k * b;
        wah.frequency.setValueAtTime(hi, at); wah.frequency.exponentialRampToValueAtTime(hi * 0.3, at + b * 0.9);
      }
      wah.frequency.setValueAtTime(500, t + R.final * b); wah.frequency.exponentialRampToValueAtTime(7000, t + (R.final + 1.2) * b);
      for (const e of SX.daftRiffEvents(bpm)) {
        const at = t + e.t;
        if (e.kind === 'guitar') {
          const v = e.mute ? 0.05 : 0.08;
          for (const m of e.mute ? [1, 1.5] : [1, 1.5, 2]) { // accord de puissance : fondamentale, quinte, octave
            this._tone('sawtooth', e.f * m, e.f * m, at, e.dur, v, drive);
            this._tone('sawtooth', e.f * m * 1.006, e.f * m * 1.006, at, e.dur, v * 0.7, drive);
          }
        } else if (e.kind === 'bass') { this._tone('sawtooth', e.f, e.f, at, e.dur, 0.16, bassLp); this._tone('sine', e.f / 2, e.f / 2, at, e.dur, 0.2, bassLp); }
        else if (e.kind === 'kick') {
          this._tone('sine', 160, 42, at, e.dur, 0.6); this._noise(at, 0.015, 0.2, 2500);
          out.gain.setValueAtTime(0.07, at); out.gain.linearRampToValueAtTime(0.16, at + b * 0.75); // pompe
        } else if (e.kind === 'clap') { this._noise(at, 0.09, 0.22, 2600); this._noise(at + 0.012, 0.07, 0.15, 3000); }
        else if (e.kind === 'hat') this._noise(at, 0.05, 0.07, 9500);
        else this._noise(at, e.dur, 0.18, 8000);
      }
      // la piste du plan s'efface sous le riff et revient en fondu, sans coupure
      const mg = this.musicBus.gain, end = t + dur;
      mg.cancelScheduledValues(t); mg.setValueAtTime(mg.value, t); mg.linearRampToValueAtTime(0.1, t + 0.12);
      mg.setValueAtTime(0.1, end - 0.2); mg.linearRampToValueAtTime(1, end + 0.7);
    }
    sfx(name, k = 0) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + 0.005, key = name + k;
      if (this.last[key] !== undefined && t - this.last[key] < 0.06) return;
      this.last[key] = t;
      switch (name) {
        case 'coin': this._tone('square', 988, 988, t, 0.06, 0.22); this._tone('square', 1319, 1319, t + 0.06, 0.18, 0.22); break;
        case 'chalk': this._noise(t, 0.05, 0.12, 5000); break;
        case 'power': this._tone('square', 200, 1400, t, 0.5, 0.18); break;
        case 'win': this._arp(['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], t, 0.07, 'square', 0.2); break;
        case 'stamp': this._noise(t, 0.15, 0.5, 900); this._tone('sine', 140, 50, t, 0.2, 0.5); break;
        case 'whoosh': this._noise(t, 0.4, 0.25, 2200); break;
        case 'meow': this._tone('triangle', 700, 1100, t, 0.12, 0.2); this._tone('triangle', 1100, 600, t + 0.12, 0.25, 0.2); break;
        case 'woof': this._tone('sawtooth', 320, 160, t, 0.12, 0.25); this._noise(t, 0.1, 0.2, 1200); break;
        case 'magie': // apparition du chamane : souffle, carillon qui monte en scintillant, grelots
          this._noise(t, 0.5, 0.18, 1800); this._arp(['E5', 'G#5', 'B5', 'E6', 'G#6', 'B6', 'E7'], t + 0.05, 0.055, 'sine', 0.16);
          for (let k = 0; k < 6; k++) this._tone('triangle', 2637 + 300 * (k % 2), 2637 + 300 * (k % 2), t + 0.3 + k * 0.07, 0.08, 0.06); break;
        case 'pouf': // il repart dans un nuage : bouffée de fumée, carillon qui redescend
          this._noise(t, 0.4, 0.3, 900); this._arp(['B6', 'G#6', 'E6', 'B5'], t + 0.05, 0.06, 'sine', 0.12); break;
        case 'moo': this._tone('sawtooth', 140, 110, t, 0.8, 0.18); this._tone('triangle', 210, 160, t, 0.8, 0.12); break;
        case 'rame': // grondement de la rame qui approche
          this._noise(t, 3.2, 0.05, 300); this._noise(t + 1.2, 2.2, 0.09, 500); this._tone('sawtooth', 45, 60, t + 0.8, 2.6, 0.05); break;
        case 'portes': // échappement d'air, puis les vantaux qui coulissent
          this._noise(t, 0.35, 0.16, 5000); this._noise(t + 0.3, 0.9, 0.06, 700); this._tone('square', 110, 90, t + 0.3, 0.8, 0.02); break;
        case 'tink': { // petit tintement, plus aigu à chaque coche (k = 0, 1, 2, 3)
          const f = 1568 * Math.pow(2, k * 4 / 12);
          this._tone('sine', f, f, t, 0.25, 0.3); this._tone('triangle', f * 2, f * 2, t, 0.12, 0.1); break;
        }
        case 'karate': // souffle, puis impact
          this._noise(t, 0.18, 0.25, 2500); this._tone('square', 220, 60, t + 0.15, 0.15, 0.45); this._noise(t + 0.15, 0.12, 0.5, 900); break;
        case 'fanfare': // cuivres : arpège majeur puis accord tenu
          for (const [n, d, l] of [['C4', 0, 0.14], ['E4', 0.15, 0.14], ['G4', 0.3, 0.14], ['C5', 0.45, 0.7]]) {
            const f = SX.noteFreq(n); this._tone('sawtooth', f, f, t + d, l, 0.12); this._tone('square', f / 2, f / 2, t + d, l, 0.06);
          }
          for (const n of ['E4', 'G4']) { const f = SX.noteFreq(n); this._tone('sawtooth', f, f, t + 0.45, 0.7, 0.08); }
          break;
        case 'jet': { // grondement de réacteurs qui monte puis s'éloigne (2,5 s)
          for (let k = 0; k < 10; k++) { const d = k * 0.25, v = 0.08 + 0.3 * Math.sin(Math.PI * k / 9); this._noise(t + d, 0.3, v, 500 + 300 * Math.sin(Math.PI * k / 9)); }
          this._tone('sawtooth', 90, 55, t, 2.4, 0.08); this._tone('sine', 1800, 1200, t + 0.3, 1.8, 0.03); break;
        }
        case 'reacteurs': { // l'A350 de face : les réacteurs hurlent puis reviennent au ralenti (decrescendo de 2,2 s)
          const c = this.ctx, end = t + 2.2;
          const sif = c.createGain(); sif.gain.setValueAtTime(0.0001, t); sif.gain.linearRampToValueAtTime(0.05, t + 0.04); sif.gain.exponentialRampToValueAtTime(0.0005, end); sif.connect(this.master);
          for (const [type, f, det] of [['sine', 3300, 0], ['sine', 3300, 11], ['sine', 2480, -7], ['sawtooth', 1650, 5]]) { // sifflement de turbine, désaccordé, qui descend
            const o = c.createOscillator(); o.type = type; o.detune.value = det;
            o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.45, end);
            o.connect(sif); o.start(t); o.stop(end + 0.05);
          }
          const bruit = (type, f0, f1, q, v) => { // bruit en boucle, filtré, qui s'éteint
            const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
            s.buffer = this.noise; s.loop = true; fl.type = type; fl.Q.value = q;
            fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, end);
            g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, end);
            s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t); s.stop(end + 0.05);
          };
          bruit('lowpass', 260, 110, 0.7, 0.5); // grondement
          bruit('bandpass', 1400, 650, 0.8, 0.22); // souffle
          const mg = this.musicBus.gain; // la musique, couverte au début, prend le dessus à mesure que le hurlement s'éteint
          mg.cancelScheduledValues(t); mg.setValueAtTime(0.35, t); mg.linearRampToValueAtTime(1, end);
          break;
        }
        case 'riff': { // riff de guitare saturée (original) : accords de puissance en mi
          const seq = [['E2', 0, 0.18], ['E2', 0.2, 0.1], ['G2', 0.32, 0.18], ['A2', 0.52, 0.3], ['E2', 0.9, 0.1], ['Bb2', 1.02, 0.18], ['A2', 1.22, 0.4]];
          for (const [n, d, l] of seq) { const f = SX.noteFreq(n); for (const m of [1, 1.5, 2]) { this._tone('sawtooth', f * m, f * m, t + d, l, 0.07); this._tone('square', f * m * 1.005, f * m, t + d, l, 0.04); } }
          break;
        }
        case 'daftriff': this._daftRiff(t, k || 140); break; // k : tempo (BPM)
        case 'roulement': { // roulement de caisse claire de 3 s qui accélère et enfle (mêmes coups que les baguettes), puis cymbale
          const coups = SX.roulementCoups ? SX.roulementCoups() : [], crash = SX.ROULEMENT_CRASH || 2.95;
          for (const c of coups) { const v = 0.06 + 0.16 * c / crash; this._noise(t + c, 0.06, v, 3200); this._tone('triangle', 210, 160, t + c, 0.04, v * 0.8); }
          for (let k = 0; k < 6; k++) this._tone('sine', 70, 45, t + k * 0.5, 0.25, 0.25); // grosse caisse sourde à chaque demi-seconde
          this._noise(t + crash, 1.4, 0.22, 7000); this._tone('sine', 150, 40, t + crash, 0.3, 0.6); break;
        }
        case 'tonnerre': // claquement de la foudre, puis grondement qui roule
          this._noise(t, 0.15, 0.5, 5000); this._noise(t + 0.1, 2.6, 0.35, 260); this._tone('sine', 55, 30, t + 0.1, 2.2, 0.4); break;
        case 'boom': // coup sourd et grave, comme une porte qui se ferme sur la matrice
          this._tone('sine', 90, 30, t, 1.2, 0.6); this._noise(t, 0.3, 0.2, 400); this._tone('square', 55, 55, t + 0.05, 0.6, 0.05); break;
        case 'freins': // crissement aigu des freins, puis l'air comprimé
          for (const [f, d] of [[2900, 0], [3350, 0.12], [2600, 0.3]]) this._tone('sine', f, f * 0.93, t + d, 1.3, 0.05);
          this._noise(t, 1.4, 0.12, 900); this._noise(t + 1.5, 0.6, 0.18, 6000); break;
        case 'pneus': // crissement bref des roues qui touchent la piste, puis le souffle des inverseurs
          this._noise(t, 0.12, 0.3, 4200); this._noise(t + 0.15, 0.1, 0.22, 3800); this._noise(t + 0.4, 1.8, 0.12, 700); break;
        case 'bell': this._tone('triangle', 2093, 2093, t, 0.35, 0.18); this._tone('triangle', 2637, 2637, t + 0.12, 0.35, 0.15); break;
        case 'pin': this._tone('triangle', 1568, 1568, t, 0.12, 0.25); this._arp(['G5', 'C6', 'E6'], t + 0.1, 0.06, 'triangle', 0.2); break;
        case 'clic': this._tone('square', 1200, 1200, t, 0.03, 0.12); break;
        case 'bravos': { // applaudissements (claquements de bruit filtré, denses puis clairsemés) et « ouais ! » de la foule
          for (let i = 0; i < 70; i++) { const d = 2.2 * Math.pow(SX.hash(i * 1.7 + 0.3), 1.6), v = 0.05 + 0.1 * (1 - d / 2.2); this._noise(t + d, 0.04, v, 2200 + 2600 * SX.hash(i * 3.1)); }
          for (let i = 0; i < 5; i++) { const f = 260 + 90 * i + 40 * SX.hash(i * 5.3), d = 0.05 * i; this._tone('sawtooth', f, f * 1.5, t + d, 0.28, 0.025); this._tone('triangle', f * 1.5, f * 1.15, t + d + 0.28, 0.45, 0.03); }
          break;
        }
      }
    }
    play(id) {
      this.stop();
      if (!this.ctx) return;
      const tr = SX.tracks[id], beat = 60 / tr.bpm, t0 = this.ctx.currentTime + 0.05;
      if (tr.voices) { // piste orchestrale : chaque voix a son instrument
        const vs = tr.voices.map((v) => ({ seq: SX.parseSeq(v.seq), inst: v.inst, vol: v.vol, i: 0, t: t0 }));
        const tickO = () => {
          const until = this.ctx.currentTime + 0.2;
          for (const v of vs) while (v.t < until) {
            const n = v.seq[v.i % v.seq.length];
            if (n.f) this._inst(v.inst, n.f, v.t, n.beats * beat, v.vol, this.musicBus);
            v.t += n.beats * beat; v.i++;
          }
        };
        tickO(); this.timer = setInterval(tickO, 50);
        return;
      }
      // chaîne « house » : filtre passe-bas qui s'ouvre, puis gain qui pompe à chaque grosse caisse
      let out = this.musicBus, pump = null;
      if (tr.filter || tr.pump) {
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6;
        f.frequency.setValueAtTime(tr.filter ? tr.filter.from : 20000, t0);
        if (tr.filter) f.frequency.exponentialRampToValueAtTime(tr.filter.to, t0 + tr.filter.time);
        pump = this.ctx.createGain(); f.connect(pump); pump.connect(this.musicBus);
        out = f; this.chain = [f, pump];
      }
      const voices = [
        { seq: SX.parseSeq(tr.lead), type: tr.wave, vol: 0.12, i: 0, t: t0 },
        { seq: SX.parseSeq(tr.bass), type: tr.filter ? 'sawtooth' : 'triangle', vol: tr.filter ? 0.2 : 0.28, i: 0, t: t0 },
        ...(tr.chops || []).map((c) => ({ seq: SX.parseSeq(c), type: 'square', vol: 0.05, gate: tr.gateChops, i: 0, t: t0 })), // guitare funk
      ];
      const drums = { pat: tr.drums, i: 0, t: t0 };
      const tick = () => {
        const until = this.ctx.currentTime + 0.12, mb = this.musicBus;
        for (const v of voices) {
          while (v.t < until) {
            const n = v.seq[v.i % v.seq.length];
            const b = 60 / SX.bpmAt(tr, v.t - t0, tr.span || 20); // tempo qui accélère (électro)
            if (n.f) this._tone(v.type, n.f, n.f, v.t, n.beats * b * (v.gate || 0.85), v.vol, out);
            v.t += n.beats * b; v.i++;
          }
        }
        while (drums.t < until) {
          const ch = drums.pat[drums.i % drums.pat.length];
          if (ch === 'k' || ch === 'c') {
            this._tone('sine', 150, 40, drums.t, 0.12, 0.45, mb);
            if (pump) { const b2 = 60 / SX.bpmAt(tr, drums.t - t0, tr.span || 20); pump.gain.setValueAtTime(1 - tr.pump, drums.t); pump.gain.linearRampToValueAtTime(1, drums.t + b2 * 0.8); }
          }
          if (ch === 's' || ch === 'c') this._noise(drums.t, 0.1, 0.16, 3500, mb);
          if (ch === 'h') this._noise(drums.t, 0.03, 0.05, 9000, mb);
          drums.t += 30 / SX.bpmAt(tr, drums.t - t0, tr.span || 20); drums.i++;
        }
      };
      tick();
      this.timer = setInterval(tick, 25);
    }
    stop() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      if (this.chain) { const ch = this.chain; this.chain = null; setTimeout(() => ch.forEach((n) => n.disconnect()), 800); } // laisse finir les notes
    }
  }
  SX.Audio = Audio;
})(globalThis.SX);
