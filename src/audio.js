// Son : musique chiptune originale et bruitages synthétisés (Web Audio API), d'après le moteur de cam-anim.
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
    titre: { bpm: 96, wave: 'triangle', lead: 'E5 G5 C6:2 B5 G5 A5:2 F5 A5 G5 E5 D5:4 E5 G5 C6:2 D6 C6 B5:2 G5 A5 B5 D6 C6:4', bass: 'C3:4 A2:4 F2:4 G2:4', drums: 'k---h---' },
    film: {
      bpm: 132, wave: 'square',
      lead: 'C5:.5 E5:.5 G5:.5 C6:.5 B5 G5 A5:.5 G5:.5 E5 C5:2 D5:.5 F5:.5 A5:.5 D6:.5 C6 A5 B5:.5 A5:.5 G5 -:2 '
        + 'E5:.5 G5:.5 C6:.5 E6:.5 D6 C6 A5:.5 C6:.5 B5 G5:2 F5:.5 A5:.5 G5:.5 E5:.5 D5 B4 C5:3 -',
      bass: 'C3:.5 C4:.5 C3:.5 C4:.5 A2:.5 A3:.5 A2:.5 A3:.5 F2:.5 F3:.5 F2:.5 F3:.5 G2:.5 G3:.5 G2:.5 G3:.5',
      drums: 'k-h-s-hkk-h-s-h-',
    },
  };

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
    sfx(name) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + 0.005;
      if (this.last[name] !== undefined && t - this.last[name] < 0.06) return;
      this.last[name] = t;
      switch (name) {
        case 'coin': this._tone('square', 988, 988, t, 0.06, 0.22); this._tone('square', 1319, 1319, t + 0.06, 0.18, 0.22); break;
        case 'chalk': this._noise(t, 0.05, 0.12, 5000); break;
        case 'power': this._tone('square', 200, 1400, t, 0.5, 0.18); break;
        case 'win': this._arp(['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], t, 0.07, 'square', 0.2); break;
        case 'stamp': this._noise(t, 0.15, 0.5, 900); this._tone('sine', 140, 50, t, 0.2, 0.5); break;
        case 'whoosh': this._noise(t, 0.4, 0.25, 2200); break;
        case 'meow': this._tone('triangle', 700, 1100, t, 0.12, 0.2); this._tone('triangle', 1100, 600, t + 0.12, 0.25, 0.2); break;
        case 'woof': this._tone('sawtooth', 320, 160, t, 0.12, 0.25); this._noise(t, 0.1, 0.2, 1200); break;
        case 'moo': this._tone('sawtooth', 140, 110, t, 0.8, 0.18); this._tone('triangle', 210, 160, t, 0.8, 0.12); break;
        case 'bell': this._tone('triangle', 2093, 2093, t, 0.35, 0.18); this._tone('triangle', 2637, 2637, t + 0.12, 0.35, 0.15); break;
        case 'pin': this._tone('triangle', 1568, 1568, t, 0.12, 0.25); this._arp(['G5', 'C6', 'E6'], t + 0.1, 0.06, 'triangle', 0.2); break;
        case 'clic': this._tone('square', 1200, 1200, t, 0.03, 0.12); break;
      }
    }
    play(id) {
      this.stop();
      if (!this.ctx) return;
      const tr = SX.tracks[id], beat = 60 / tr.bpm, t0 = this.ctx.currentTime + 0.05;
      const voices = [
        { seq: SX.parseSeq(tr.lead), type: tr.wave, vol: 0.12, i: 0, t: t0 },
        { seq: SX.parseSeq(tr.bass), type: 'triangle', vol: 0.28, i: 0, t: t0 },
      ];
      const drums = { pat: tr.drums, i: 0, t: t0 };
      const tick = () => {
        const until = this.ctx.currentTime + 0.12, mb = this.musicBus;
        for (const v of voices) {
          while (v.t < until) {
            const n = v.seq[v.i % v.seq.length];
            if (n.f) this._tone(v.type, n.f, n.f, v.t, n.beats * beat * 0.85, v.vol, mb);
            v.t += n.beats * beat; v.i++;
          }
        }
        while (drums.t < until) {
          const ch = drums.pat[drums.i % drums.pat.length];
          if (ch === 'k') this._tone('sine', 150, 40, drums.t, 0.12, 0.45, mb);
          if (ch === 's') this._noise(drums.t, 0.1, 0.16, 3500, mb);
          if (ch === 'h') this._noise(drums.t, 0.03, 0.05, 9000, mb);
          drums.t += beat / 2; drums.i++;
        }
      };
      tick();
      this.timer = setInterval(tick, 25);
    }
    stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  }
  SX.Audio = Audio;
})(globalThis.SX);
