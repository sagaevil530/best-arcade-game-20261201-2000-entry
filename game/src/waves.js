// WaveDirector — the difficulty curve. Each wave has a spawn budget that
// grows with the wave number and a mix that shifts from slow shards toward
// hunter drones and drift mines. The wave ends when everything spawned has
// been destroyed, then the next wave starts with a banner.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  ASTEROID_SPEED_BASE,
  ASTEROID_SPEED_WAVE,
  DRONE_SPEED_BASE,
  DRONE_SPEED_WAVE,
  WAVE_SPAWN_START,
  WAVE_SPAWN_MIN,
  WAVE_SPAWN_STEP,
} from './config.js';
import { randomPointOnEdge } from './random.js';
import { createAsteroid, createDrone, createMine } from './entities.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.spawnInterval = WAVE_SPAWN_START;
    this.betweenWaves = 0;
    this.active = false;
  }

  startWave(wave) {
    this.wave = wave;
    this.spawnQueue = this.buildQueue(wave);
    this.spawnInterval = Math.max(WAVE_SPAWN_MIN, WAVE_SPAWN_START - WAVE_SPAWN_STEP * wave);
    this.spawnTimer = 0.6;
    this.active = true;
    return this.waveLabel(wave);
  }

  buildQueue(wave) {
    const queue = [];
    const asteroids = Math.min(4 + wave * 2, 22);
    for (let i = 0; i < asteroids; i++) queue.push('asteroid-big');
    const drones = wave >= 2 ? Math.min(wave - 1, 6) : 0;
    for (let i = 0; i < drones; i++) queue.push('drone');
    const mines = wave >= 3 ? Math.min(wave - 2, 5) : 0;
    for (let i = 0; i < mines; i++) queue.push('mine');
    // Shuffle so the mix arrives in a readable order, not clumped by type.
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    return queue;
  }

  waveLabel(wave) {
    if (wave === 1) return 'WAVE 1 — THE BELT WAKES';
    if (wave === 2) return 'WAVE 2 — DRONES INBOUND';
    if (wave === 3) return 'WAVE 3 — MINEFIELD';
    if (wave % 5 === 0) return `WAVE ${wave} — SWARM SURGE`;
    return `WAVE ${wave}`;
  }

  update(dt, game) {
    if (!this.active) return;
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.spawnInterval;
        const type = this.spawnQueue.shift();
        this.spawnOne(type, game);
      }
    }
  }

  spawnOne(type, game) {
    const speedScale = 1 + (ASTEROID_SPEED_WAVE / ASTEROID_SPEED_BASE) * (this.wave - 1) * 0.5;
    if (type === 'asteroid-big') {
      const point = randomPointOnEdge(this.rng, VIEW_WIDTH, VIEW_HEIGHT, 50);
      game.asteroids.push(createAsteroid(this.rng, 'big', point.x, point.y, speedScale));
    } else if (type === 'drone') {
      const point = randomPointOnEdge(this.rng, VIEW_WIDTH, VIEW_HEIGHT, 50);
      const droneScale = 1 + (DRONE_SPEED_WAVE / DRONE_SPEED_BASE) * (this.wave - 1) * 0.5;
      game.drones.push(createDrone(this.rng, point.x, point.y, droneScale));
    } else if (type === 'mine') {
      const point = randomPointOnEdge(this.rng, VIEW_WIDTH, VIEW_HEIGHT, 50);
      game.mines.push(createMine(this.rng, point.x, point.y));
    }
  }

  get isWaveClear() {
    return this.active && this.spawnQueue.length === 0;
  }

  reset() {
    this.wave = 0;
    this.spawnQueue = [];
    this.active = false;
    this.betweenWaves = 0;
  }
}
