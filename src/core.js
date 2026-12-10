// Moteur : constantes, chronologie des scènes, particules.
globalThis.SX = globalThis.SX || {};
(function (CAM) {
  CAM.W = 320;
  CAM.H = 180;

  CAM.clampDt = (dt) => Math.min(dt, 0.1);

  // Pseudo-aléatoire déterministe : même n -> même valeur dans [0,1).
  CAM.hash = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  CAM.timeline = (scenes) => {
    const starts = [];
    let total = 0;
    for (const s of scenes) { starts.push(total); total += s.duration; }
    return {
      total,
      at(t) {
        if (t >= total) {
          const i = scenes.length - 1;
          return { index: i, scene: scenes[i], local: scenes[i].duration };
        }
        let i = 0;
        while (i < scenes.length - 1 && t >= starts[i + 1]) i++;
        return { index: i, scene: scenes[i], local: Math.max(0, t - starts[i]) };
      },
    };
  };

  class Particles {
    constructor(max = 300) { this.max = max; this.list = []; }
    get count() { return this.list.length; }
    burst(x, y, n, o = {}) {
      const colors = o.colors || ['#ffd34e', '#ffffff', '#ff7a3d'];
      const speed = o.speed ?? 60, life = o.life ?? 0.8;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
        this.list.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 0),
          life, max: life, g: o.gravity ?? 120, size: o.size ?? 1,
          color: colors[i % colors.length],
        });
      }
      if (this.list.length > this.max) this.list.splice(0, this.list.length - this.max);
    }
    update(dt) {
      for (const p of this.list) {
        p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      }
      this.list = this.list.filter((p) => p.life > 0);
    }
    draw(g) {
      for (const p of this.list) {
        g.fillStyle = p.color;
        const s = p.life / p.max > 0.5 ? p.size : Math.max(1, p.size - 1);
        g.fillRect(Math.round(p.x), Math.round(p.y), s, s);
      }
    }
    clear() { this.list = []; }
  }
  CAM.Particles = Particles;
})(globalThis.SX);
