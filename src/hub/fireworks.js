// Quiet fireworks over the lake, behind the countdown. A nod to the
// Fourth of July show in the Bay Pointe walkthrough.

const PALETTE = [
  ['#f4d9a0', '#d8b46a'],
  ['#fbf3e2', '#9dbbdc'],
  ['#e8a0b4', '#f4d9a0'],
  ['#9dbbdc', '#fbf3e2'],
];

export class Fireworks {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.rockets = [];
    this.sparks = [];
    this.running = false;
    this.nextLaunch = 0;
    this.tick = this.tick.bind(this);
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    if (this.running || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.running = true;
    this.last = performance.now();
    this.nextLaunch = this.last + 600;
    requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
  }

  launch() {
    const horizon = this.h - 96;
    // keep bursts toward the sides and top so the numbers stay clear
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = this.w / 2 + side * this.w * (0.18 + Math.random() * 0.3);
    const targetY = this.h * (0.1 + Math.random() * 0.26);
    const speed = Math.sqrt(2 * 520 * (horizon - targetY));
    this.rockets.push({ x, y: horizon, vx: (Math.random() - 0.5) * 30, vy: -speed, targetY, colors: PALETTE[(Math.random() * PALETTE.length) | 0] });
  }

  burst(r) {
    const n = 46 + ((Math.random() * 30) | 0);
    const power = 70 + Math.random() * 70;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const v = power * (0.55 + Math.random() * 0.45);
      this.sparks.push({
        x: r.x, y: r.y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 1, decay: 0.45 + Math.random() * 0.35,
        color: r.colors[i % 2],
        size: 1.1 + Math.random() * 1.1,
      });
    }
  }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    const g = this.g;

    // fade what's there into transparency, leaving short trails
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0,0,0,0.2)';
    g.fillRect(0, 0, this.w, this.h);
    g.globalCompositeOperation = 'lighter';

    if (now > this.nextLaunch) {
      this.launch();
      this.nextLaunch = now + 1100 + Math.random() * 1700;
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.vy += 520 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      g.fillStyle = 'rgba(251,243,226,0.8)';
      g.beginPath();
      g.arc(r.x, r.y, 1.3, 0, Math.PI * 2);
      g.fill();
      if (r.vy >= -20 || r.y <= r.targetY) {
        this.burst(r);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.vx *= 1 - 1.6 * dt;
      s.vy = s.vy * (1 - 1.6 * dt) + 60 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= s.decay * dt;
      if (s.life <= 0) { this.sparks.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, s.life * 1.4) * 0.85;
      g.fillStyle = s.color;
      g.beginPath();
      g.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    requestAnimationFrame(this.tick);
  }
}
