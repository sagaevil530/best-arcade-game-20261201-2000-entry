// Particles — one pool for explosion sparks, engine thrust, shockwave rings
// and floating score popups. Pure visual juice; it never affects gameplay.

import { PARTICLE_CAP } from './config.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.texts = [];
  }

  get count() {
    return this.particles.length;
  }

  addParticle(particle) {
    if (this.particles.length >= PARTICLE_CAP) this.particles.shift();
    this.particles.push(particle);
  }

  explosion(x, y, color, count, speed, size = 3) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.3 + Math.random() * 0.7);
      this.addParticle({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 0.5 + Math.random() * 0.5,
        maxLife: 1,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        drag: 0.94,
      });
    }
    this.rings.push({ x, y, radius: 6, maxRadius: 70 + Math.random() * 40, life: 0.45, maxLife: 0.45, color });
  }

  sparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.4 + Math.random() * 0.6);
      this.addParticle({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5,
        size: 2,
        color,
        drag: 0.9,
      });
    }
  }

  thrust(x, y, angle, color) {
    const spread = 0.5;
    const a = angle + Math.PI + (Math.random() - 0.5) * spread;
    const velocity = 120 + Math.random() * 90;
    this.addParticle({
      x, y,
      vx: Math.cos(a) * velocity,
      vy: Math.sin(a) * velocity,
      life: 0.25 + Math.random() * 0.2,
      maxLife: 0.45,
      size: 2.5 + Math.random() * 2,
      color,
      drag: 0.92,
    });
  }

  scorePopup(x, y, text, color) {
    this.texts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.life -= dt;
      ring.radius += (ring.maxRadius - ring.radius) * dt * 9;
      if (ring.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 42 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ring of this.rings) {
      const alpha = Math.max(0, ring.life / ring.maxLife);
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    for (const t of this.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.texts.length = 0;
  }
}
