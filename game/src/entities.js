// Entities — factories and canvas drawing for every thing that flies in the
// belt: the salvage skiff, its bolts, shard asteroids, hunter drones, drift
// mines and salvage pickups. Update and collision logic lives in game.js.

import { COLORS, VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { range } from './random.js';

// --- factories ---

export function createPlayer(x, y) {
  return {
    kind: 'player',
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    radius: 15,
    fireCooldown: 0,
    invuln: 0,
    shield: false,
    thrusting: false,
    alive: true,
  };
}

export function createBullet(x, y, angle, speed, friendly, radius = 4) {
  return {
    kind: 'bullet',
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle,
    radius,
    friendly,
    life: 0.9,
  };
}

export function createAsteroid(rng, size, x, y, speedScale = 1) {
  const radius = size === 'big' ? 46 : size === 'medium' ? 28 : 16;
  const angle = rng() * Math.PI * 2;
  const speed = (55 + rng() * 45) * speedScale;
  const points = [];
  const count = size === 'big' ? 11 : size === 'medium' ? 9 : 8;
  for (let i = 0; i < count; i++) {
    points.push(0.72 + rng() * 0.38);
  }
  return {
    kind: 'asteroid',
    size,
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    rotation: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * 2.4,
    points,
    craters: [
      { dx: range(rng, -0.4, 0.4), dy: range(rng, -0.4, 0.4), r: range(rng, 0.12, 0.22) },
      { dx: range(rng, -0.4, 0.4), dy: range(rng, -0.4, 0.4), r: range(rng, 0.1, 0.18) },
    ],
  };
}

export function createDrone(rng, x, y, speedScale = 1) {
  return {
    kind: 'drone',
    x, y,
    vx: 0, vy: 0,
    radius: 17,
    speed: (95 + rng() * 30) * speedScale,
    angle: 0,
    fireTimer: 1.2 + rng() * 1.2,
    wobble: rng() * Math.PI * 2,
  };
}

export function createMine(rng, x, y) {
  return {
    kind: 'mine',
    x, y,
    vx: (rng() - 0.5) * 36,
    vy: (rng() - 0.5) * 36,
    radius: 15,
    rotation: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * 1.2,
    pulse: rng() * Math.PI * 2,
    armed: true,
  };
}

export function createPickup(kind, x, y) {
  return {
    kind: 'pickup',
    pickupKind: kind, // 'core' | 'shield' | 'bomb'
    x, y,
    vx: (Math.random() - 0.5) * 40,
    vy: (Math.random() - 0.5) * 40,
    radius: kind === 'core' ? 9 : 13,
    life: 11,
    bob: Math.random() * Math.PI * 2,
  };
}

// --- shared helpers ---

export function wrapPosition(entity) {
  const margin = 60;
  if (entity.x < -margin) entity.x = VIEW_WIDTH + margin;
  if (entity.x > VIEW_WIDTH + margin) entity.x = -margin;
  if (entity.y < -margin) entity.y = VIEW_HEIGHT + margin;
  if (entity.y > VIEW_HEIGHT + margin) entity.y = -margin;
}

export function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

// --- drawing ---

export function drawPlayer(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  if (player.invuln > 0 && Math.floor(time * 14) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  // engine flame
  if (player.thrusting) {
    const flame = 16 + Math.random() * 10;
    ctx.fillStyle = COLORS.playerFlame;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
  }
  // hull: dart-shaped salvage skiff
  ctx.fillStyle = COLORS.playerBody;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -12);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -12);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  if (player.shield) {
    ctx.save();
    ctx.globalAlpha = 0.75 + Math.sin(time * 6) * 0.15;
    ctx.strokeStyle = COLORS.shieldRing;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBullet(ctx, bullet) {
  ctx.save();
  ctx.translate(bullet.x, bullet.y);
  ctx.rotate(bullet.angle);
  ctx.fillStyle = bullet.friendly ? COLORS.bullet : COLORS.enemyBullet;
  ctx.shadowColor = bullet.friendly ? COLORS.bullet : COLORS.enemyBullet;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawAsteroid(ctx, asteroid) {
  ctx.save();
  ctx.translate(asteroid.x, asteroid.y);
  ctx.rotate(asteroid.rotation);
  ctx.beginPath();
  const n = asteroid.points.length;
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const r = asteroid.radius * asteroid.points[i];
    if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fillStyle = COLORS.asteroidFill;
  ctx.fill();
  ctx.strokeStyle = COLORS.asteroidEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.asteroidCrater;
  for (const crater of asteroid.craters) {
    ctx.beginPath();
    ctx.arc(crater.dx * asteroid.radius, crater.dy * asteroid.radius, crater.r * asteroid.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDrone(ctx, drone, time) {
  ctx.save();
  ctx.translate(drone.x, drone.y);
  ctx.rotate(drone.angle);
  // twin prongs
  ctx.fillStyle = COLORS.droneBody;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, -14);
  ctx.lineTo(-14, -6);
  ctx.lineTo(-14, 6);
  ctx.lineTo(-8, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // hunting eye
  const blink = 0.7 + Math.sin(time * 5 + drone.wobble) * 0.3;
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.droneEye;
  ctx.beginPath();
  ctx.arc(4, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawMine(ctx, mine, time) {
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.rotate(mine.rotation);
  const pulse = 0.75 + Math.sin(time * 6 + mine.pulse) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.mineBody;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
    ctx.lineTo(Math.cos(angle) * 20, Math.sin(angle) * 20);
    ctx.lineTo(Math.cos(angle + 0.22) * 8, Math.sin(angle + 0.22) * 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLORS.mineBody;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a1f00';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPickup(ctx, pickup, time) {
  ctx.save();
  ctx.translate(pickup.x, pickup.y + Math.sin(time * 3 + pickup.bob) * 3);
  const glow = 0.7 + Math.sin(time * 5 + pickup.bob) * 0.3;
  ctx.globalAlpha = glow;
  ctx.shadowBlur = 12;
  if (pickup.pickupKind === 'core') {
    ctx.shadowColor = COLORS.coreFill;
    ctx.fillStyle = COLORS.coreFill;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.coreEdge;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (pickup.pickupKind === 'shield') {
    ctx.shadowColor = COLORS.shieldRing;
    ctx.strokeStyle = COLORS.shieldRing;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.shieldRing;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = COLORS.bombIcon;
    ctx.fillStyle = COLORS.bombIcon;
    ctx.beginPath();
    ctx.arc(0, 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.bombIcon;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, -5);
    ctx.quadraticCurveTo(12, -12, 16, -8);
    ctx.stroke();
  }
  ctx.restore();
}
