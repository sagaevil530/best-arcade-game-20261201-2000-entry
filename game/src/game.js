// Game — the state machine and the rules. Owns the player, every entity
// list, the score, the combo, lives, bombs and the wave flow, and calls out
// to render.js for drawing and audio.js for sound.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  PLAYER_RADIUS,
  PLAYER_THRUST,
  PLAYER_DRAG,
  PLAYER_MAX_SPEED,
  PLAYER_FIRE_INTERVAL,
  BULLET_SPEED,
  BULLET_RADIUS,
  INVULN_AFTER_HIT,
  MAX_LIVES,
  START_LIVES,
  START_BOMBS,
  MAX_BOMBS,
  SCORE_ASTEROID_SMALL,
  SCORE_ASTEROID_MEDIUM,
  SCORE_ASTEROID_BIG,
  SCORE_DRONE,
  SCORE_MINE,
  SCORE_CORE,
  SCORE_WAVE_CLEAR,
  EXTRA_LIFE_EVERY,
  COMBO_WINDOW,
  COMBO_PER_STEP,
  MAX_MULTIPLIER,
  DRONE_FIRE_INTERVAL,
  ENEMY_BULLET_SPEED,
  MINE_TRIGGER_RADIUS,
  MINE_BLAST_RADIUS,
  SHAKE_MAX,
  COLORS,
} from './config.js';
import { makeRandom, range } from './random.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import { ParticleSystem } from './particles.js';
import { WaveDirector } from './waves.js';
import {
  Background,
  drawHud,
  drawWaveBanner,
  drawLowLivesVignette,
  drawTitleScreen,
  drawPauseScreen,
  drawGameOverScreen,
} from './render.js';
import {
  createPlayer,
  createBullet,
  createAsteroid,
  createDrone,
  createMine,
  createPickup,
  wrapPosition,
  distanceSquared,
  drawPlayer,
  drawBullet,
  drawAsteroid,
  drawDrone,
  drawMine,
  drawPickup,
} from './entities.js';

const BEST_KEY = 'nova-salvage-best';

export class Game {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rng = makeRandom(seed >>> 0 || 1);
    this.input = new Input(canvas);
    this.sound = new SoundEngine();
    this.particles = new ParticleSystem();
    this.background = new Background(this.rng);
    this.waves = new WaveDirector(this.rng);
    this.best = this.loadBest();
    this.time = 0;
    this.trauma = 0;
    this.frozen = false;
    this.reset();
  }

  loadBest() {
    try {
      const value = window.localStorage.getItem(BEST_KEY);
      return value ? parseInt(value, 10) || 0 : 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem(BEST_KEY, String(this.best));
    } catch {
      // Storage may be unavailable (private mode, sandbox): best score is a bonus, not a rule.
    }
  }

  reset() {
    this.state = 'title';
    this.score = 0;
    this.lives = START_LIVES;
    this.bombs = START_BOMBS;
    this.multiplier = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 1;
    this.kills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.nextExtraLifeAt = EXTRA_LIFE_EVERY;
    this.player = createPlayer(VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
    this.bullets = [];
    this.enemyBullets = [];
    this.asteroids = [];
    this.drones = [];
    this.mines = [];
    this.pickups = [];
    this.bannerText = '';
    this.bannerTimer = 0;
    this.betweenWavesTimer = 0;
    this.gameOverStats = null;
    this.newBest = false;
    this.waves.reset();
    this.particles.clear();
    this.trauma = 0;
    // A few drifting shards behind the title screen so it feels alive.
    for (let i = 0; i < 5; i++) {
      this.asteroids.push(createAsteroid(this.rng, 'medium',
        range(this.rng, 80, VIEW_WIDTH - 80), range(this.rng, 80, VIEW_HEIGHT - 80), 0.6));
    }
  }

  startGame() {
    this.reset();
    this.state = 'playing';
    this.sound.ensure();
    this.sound.startMusic();
    this.bannerText = this.waves.startWave(1);
    this.bannerTimer = 2.4;
    this.sound.waveHorn();
  }

  get accuracy() {
    return this.shotsFired === 0 ? 0 : Math.round((this.shotsHit / this.shotsFired) * 100);
  }

  addScore(base, x, y) {
    const gained = base * this.multiplier;
    this.score += gained;
    this.particles.scorePopup(x, y, `+${gained}`, COLORS.hudGold);
    if (this.score >= this.nextExtraLifeAt) {
      this.nextExtraLifeAt += EXTRA_LIFE_EVERY;
      if (this.lives < MAX_LIVES) {
        this.lives += 1;
        this.sound.extraLife();
        this.particles.scorePopup(this.player.x, this.player.y - 40, 'EXTRA LIFE!', COLORS.playerBody);
      }
    }
    return gained;
  }

  registerKill() {
    this.kills += 1;
    this.combo += 1;
    this.comboTimer = COMBO_WINDOW;
    this.multiplier = Math.min(MAX_MULTIPLIER, 1 + Math.floor(this.combo / COMBO_PER_STEP));
    if (this.multiplier > this.bestCombo) this.bestCombo = this.multiplier;
  }

  dropPickup(x, y, roll) {
    if (roll < 0.55) {
      this.pickups.push(createPickup('core', x, y));
    } else if (roll < 0.62 && !this.player.shield) {
      this.pickups.push(createPickup('shield', x, y));
    } else if (roll < 0.7 && this.bombs < MAX_BOMBS) {
      this.pickups.push(createPickup('bomb', x, y));
    }
  }

  destroyAsteroid(asteroid, awardScore) {
    const index = this.asteroids.indexOf(asteroid);
    if (index >= 0) this.asteroids.splice(index, 1);
    this.particles.explosion(asteroid.x, asteroid.y, COLORS.asteroidEdge, asteroid.size === 'big' ? 26 : 16, 260);
    this.sound.explosion(asteroid.size === 'big');
    this.trauma = Math.min(1, this.trauma + (asteroid.size === 'big' ? 0.35 : 0.18));
    if (awardScore) {
      const base = asteroid.size === 'big' ? SCORE_ASTEROID_BIG
        : asteroid.size === 'medium' ? SCORE_ASTEROID_MEDIUM : SCORE_ASTEROID_SMALL;
      this.registerKill();
      this.addScore(base, asteroid.x, asteroid.y);
      this.dropPickup(asteroid.x, asteroid.y, this.rng());
    }
    if (asteroid.size === 'big' || asteroid.size === 'medium') {
      const childSize = asteroid.size === 'big' ? 'medium' : 'small';
      for (let i = 0; i < 2; i++) {
        const child = createAsteroid(this.rng, childSize, asteroid.x, asteroid.y, 1.2);
        child.vx += (this.rng() - 0.5) * 120;
        child.vy += (this.rng() - 0.5) * 120;
        this.asteroids.push(child);
      }
    }
  }

  destroyDrone(drone, awardScore) {
    const index = this.drones.indexOf(drone);
    if (index >= 0) this.drones.splice(index, 1);
    this.particles.explosion(drone.x, drone.y, COLORS.droneBody, 30, 320);
    this.sound.explosion(true);
    this.trauma = Math.min(1, this.trauma + 0.3);
    if (awardScore) {
      this.registerKill();
      this.addScore(SCORE_DRONE, drone.x, drone.y);
      this.dropPickup(drone.x, drone.y, this.rng());
    }
  }

  detonateMine(mine, awardScore) {
    const index = this.mines.indexOf(mine);
    if (index >= 0) this.mines.splice(index, 1);
    this.particles.explosion(mine.x, mine.y, COLORS.mineBody, 34, 380);
    this.sound.explosion(true);
    this.trauma = Math.min(1, this.trauma + 0.45);
    if (awardScore) {
      this.registerKill();
      this.addScore(SCORE_MINE, mine.x, mine.y);
      this.dropPickup(mine.x, mine.y, this.rng());
    }
  }

  playerHit() {
    if (this.player.invuln > 0 || this.state !== 'playing') return;
    if (this.player.shield) {
      this.player.shield = false;
      this.player.invuln = 1.2;
      this.sound.playerHit();
      this.particles.explosion(this.player.x, this.player.y, COLORS.shieldRing, 20, 240);
      this.trauma = Math.min(1, this.trauma + 0.4);
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
    this.sound.playerHit();
    this.particles.explosion(this.player.x, this.player.y, COLORS.playerBody, 40, 360);
    this.particles.explosion(this.player.x, this.player.y, COLORS.playerFlame, 24, 240);
    this.trauma = 1;
    if (this.lives <= 0) {
      this.endGame();
    } else {
      this.player.invuln = INVULN_AFTER_HIT;
      this.player.x = VIEW_WIDTH / 2;
      this.player.y = VIEW_HEIGHT / 2;
      this.player.vx = 0;
      this.player.vy = 0;
    }
  }

  endGame() {
    this.state = 'gameover';
    this.player.alive = false;
    this.sound.gameOver();
    this.sound.stopMusic();
    this.newBest = this.score > this.best;
    if (this.newBest) {
      this.best = this.score;
      this.saveBest();
    }
    this.gameOverStats = {
      score: this.score,
      wave: this.waves.wave,
      kills: this.kills,
      accuracy: this.accuracy,
      bestCombo: this.bestCombo,
      best: this.best,
      newBest: this.newBest,
      time: this.time,
    };
  }

  useBomb() {
    if (this.state !== 'playing' || this.bombs <= 0) return;
    this.bombs -= 1;
    this.sound.bomb();
    this.trauma = 1;
    this.particles.rings.push({
      x: this.player.x, y: this.player.y, radius: 10, maxRadius: 900,
      life: 0.7, maxLife: 0.7, color: COLORS.bombIcon,
    });
    for (const asteroid of [...this.asteroids]) {
      this.destroyAsteroid(asteroid, true);
    }
    for (const drone of [...this.drones]) this.destroyDrone(drone, true);
    for (const mine of [...this.mines]) this.detonateMine(mine, true);
    this.enemyBullets.length = 0;
    this.combo = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
  }

  // --- per-frame update ---

  update(dt) {
    this.time += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    if (this.input.wasPressed('KeyM')) {
      this.sound.setMuted(!this.sound.muted);
    }

    if (this.state === 'title') {
      this.updateAmbient(dt);
      if (this.input.wasPressed('Enter') || this.input.mouseClicked) {
        this.startGame();
      }
      this.particles.update(dt);
      return;
    }

    if (this.state === 'gameover') {
      this.updateAmbient(dt);
      if (this.input.wasPressed('KeyR') || this.input.mouseClicked) {
        this.startGame();
      }
      this.particles.update(dt);
      return;
    }

    if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.sound.stopMusic();
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.sound.startMusic();
      }
    }
    if (this.state === 'paused') {
      if (this.input.mouseClicked) {
        this.state = 'playing';
        this.sound.startMusic();
      }
      return;
    }

    if (this.input.wasPressed('Space')) this.useBomb();
    this.updatePlayer(dt);
    this.updateBullets(dt);
    this.updateAsteroids(dt);
    this.updateDrones(dt);
    this.updateMines(dt);
    this.updatePickups(dt);
    this.waves.update(dt, this);
    this.checkWaveClear(dt);
    this.particles.update(dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }
  }

  updateAmbient(dt) {
    for (const asteroid of this.asteroids) {
      asteroid.x += asteroid.vx * dt;
      asteroid.y += asteroid.vy * dt;
      asteroid.rotation += asteroid.spin * dt;
      wrapPosition(asteroid);
    }
  }

  updatePlayer(dt) {
    const player = this.player;
    if (!player.alive) return;
    const mx = this.input.moveX;
    const my = this.input.moveY;
    player.thrusting = mx !== 0 || my !== 0;
    if (player.thrusting) {
      const length = Math.hypot(mx, my);
      player.vx += (mx / length) * PLAYER_THRUST * dt;
      player.vy += (my / length) * PLAYER_THRUST * dt;
      const flameX = player.x - Math.cos(player.angle) * 16;
      const flameY = player.y - Math.sin(player.angle) * 16;
      this.particles.thrust(flameX, flameY, player.angle, COLORS.playerFlame);
    }
    player.vx *= Math.pow(PLAYER_DRAG, dt * 60);
    player.vy *= Math.pow(PLAYER_DRAG, dt * 60);
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER_MAX_SPEED) {
      player.vx = (player.vx / speed) * PLAYER_MAX_SPEED;
      player.vy = (player.vy / speed) * PLAYER_MAX_SPEED;
    }
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.max(PLAYER_RADIUS, Math.min(VIEW_WIDTH - PLAYER_RADIUS, player.x));
    player.y = Math.max(PLAYER_RADIUS, Math.min(VIEW_HEIGHT - PLAYER_RADIUS, player.y));
    player.angle = Math.atan2(this.input.mouseY - player.y, this.input.mouseX - player.x);
    if (player.invuln > 0) player.invuln -= dt;

    player.fireCooldown -= dt;
    if (this.input.firing && player.fireCooldown <= 0) {
      player.fireCooldown = PLAYER_FIRE_INTERVAL;
      const noseX = player.x + Math.cos(player.angle) * 20;
      const noseY = player.y + Math.sin(player.angle) * 20;
      this.bullets.push(createBullet(noseX, noseY, player.angle, BULLET_SPEED, true, BULLET_RADIUS));
      this.shotsFired += 1;
      this.sound.shoot();
      this.particles.sparks(noseX, noseY, COLORS.bullet, 2, 120);
    }
  }

  updateBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.life <= 0 || bullet.x < -20 || bullet.x > VIEW_WIDTH + 20
        || bullet.y < -20 || bullet.y > VIEW_HEIGHT + 20) {
        this.bullets.splice(i, 1);
        continue;
      }
      // Friendly bolts vs asteroids, drones and mines.
      let consumed = false;
      for (const asteroid of [...this.asteroids]) {
        if (distanceSquared(bullet, asteroid) < (bullet.radius + asteroid.radius) ** 2) {
          this.shotsHit += 1;
          this.destroyAsteroid(asteroid, true);
          consumed = true;
          break;
        }
      }
      if (!consumed) {
        for (const drone of [...this.drones]) {
          if (distanceSquared(bullet, drone) < (bullet.radius + drone.radius) ** 2) {
            this.shotsHit += 1;
            this.destroyDrone(drone, true);
            consumed = true;
            break;
          }
        }
      }
      if (!consumed) {
        for (const mine of [...this.mines]) {
          if (distanceSquared(bullet, mine) < (bullet.radius + mine.radius) ** 2) {
            this.shotsHit += 1;
            this.detonateMine(mine, true);
            consumed = true;
            break;
          }
        }
      }
      if (consumed) this.bullets.splice(i, 1);
    }

    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const bullet = this.enemyBullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.life <= 0 || bullet.x < -20 || bullet.x > VIEW_WIDTH + 20
        || bullet.y < -20 || bullet.y > VIEW_HEIGHT + 20) {
        this.enemyBullets.splice(i, 1);
        continue;
      }
      if (this.player.alive && this.state === 'playing'
        && distanceSquared(bullet, this.player) < (bullet.radius + PLAYER_RADIUS) ** 2) {
        this.enemyBullets.splice(i, 1);
        this.playerHit();
      }
    }
  }

  updateAsteroids(dt) {
    for (const asteroid of [...this.asteroids]) {
      asteroid.x += asteroid.vx * dt;
      asteroid.y += asteroid.vy * dt;
      asteroid.rotation += asteroid.spin * dt;
      wrapPosition(asteroid);
      if (this.player.alive && this.state === 'playing'
        && distanceSquared(asteroid, this.player) < (asteroid.radius + PLAYER_RADIUS - 4) ** 2) {
        this.destroyAsteroid(asteroid, false);
        this.playerHit();
      }
    }
  }

  updateDrones(dt) {
    for (const drone of [...this.drones]) {
      const dx = this.player.x - drone.x;
      const dy = this.player.y - drone.y;
      const dist = Math.hypot(dx, dy) || 1;
      drone.wobble += dt * 3;
      const steer = 0.9 + Math.sin(drone.wobble) * 0.25;
      drone.vx += (dx / dist) * drone.speed * steer * dt;
      drone.vy += (dy / dist) * drone.speed * steer * dt;
      const speed = Math.hypot(drone.vx, drone.vy);
      const maxSpeed = drone.speed * 1.6;
      if (speed > maxSpeed) {
        drone.vx = (drone.vx / speed) * maxSpeed;
        drone.vy = (drone.vy / speed) * maxSpeed;
      }
      drone.x += drone.vx * dt;
      drone.y += drone.vy * dt;
      drone.angle = Math.atan2(drone.vy, drone.vx);
      wrapPosition(drone);
      drone.fireTimer -= dt;
      if (drone.fireTimer <= 0 && dist < 520 && this.player.alive && this.state === 'playing') {
        drone.fireTimer = DRONE_FIRE_INTERVAL * (0.8 + this.rng() * 0.5);
        const aim = Math.atan2(dy, dx);
        this.enemyBullets.push(createBullet(
          drone.x + Math.cos(aim) * 20, drone.y + Math.sin(aim) * 20,
          aim, ENEMY_BULLET_SPEED, false, 6,
        ));
        this.sound.enemyShoot();
      }
      if (this.player.alive && this.state === 'playing'
        && distanceSquared(drone, this.player) < (drone.radius + PLAYER_RADIUS - 4) ** 2) {
        this.destroyDrone(drone, false);
        this.playerHit();
      }
    }
  }

  updateMines(dt) {
    for (const mine of [...this.mines]) {
      mine.x += mine.vx * dt;
      mine.y += mine.vy * dt;
      mine.rotation += mine.spin * dt;
      mine.pulse += dt;
      wrapPosition(mine);
      if (this.player.alive && this.state === 'playing') {
        const dist = Math.hypot(this.player.x - mine.x, this.player.y - mine.y);
        if (dist < MINE_TRIGGER_RADIUS) {
          this.detonateMine(mine, false);
          if (dist < MINE_BLAST_RADIUS) this.playerHit();
        }
      }
    }
  }

  updatePickups(dt) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i];
      pickup.life -= dt;
      if (pickup.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      // Cores drift toward the skiff when it comes close — collecting feels good.
      if (this.player.alive) {
        const dx = this.player.x - pickup.x;
        const dy = this.player.y - pickup.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 130) {
          pickup.vx += (dx / dist) * 500 * dt;
          pickup.vy += (dy / dist) * 500 * dt;
        }
      }
      pickup.x += pickup.vx * dt;
      pickup.y += pickup.vy * dt;
      pickup.vx *= 0.98;
      pickup.vy *= 0.98;
      wrapPosition(pickup);
      if (this.player.alive && this.state === 'playing'
        && distanceSquared(pickup, this.player) < (pickup.radius + PLAYER_RADIUS + 6) ** 2) {
        this.collectPickup(pickup);
        this.pickups.splice(i, 1);
      }
    }
  }

  collectPickup(pickup) {
    if (pickup.pickupKind === 'core') {
      this.addScore(SCORE_CORE, pickup.x, pickup.y - 10);
      this.sound.pickup();
      this.particles.sparks(pickup.x, pickup.y, COLORS.coreFill, 10, 200);
    } else if (pickup.pickupKind === 'shield') {
      this.player.shield = true;
      this.sound.shieldUp();
      this.particles.scorePopup(pickup.x, pickup.y - 16, 'SHIELD UP', COLORS.shieldRing);
    } else if (pickup.pickupKind === 'bomb') {
      this.bombs = Math.min(MAX_BOMBS, this.bombs + 1);
      this.sound.pickup();
      this.particles.scorePopup(pickup.x, pickup.y - 16, '+1 NOVA BOMB', COLORS.bombIcon);
    }
  }

  checkWaveClear(dt) {
    if (!this.waves.isWaveClear) return;
    if (this.asteroids.length === 0 && this.drones.length === 0 && this.mines.length === 0) {
      this.betweenWavesTimer += dt;
      if (this.betweenWavesTimer > 1.6) {
        this.betweenWavesTimer = 0;
        const bonus = SCORE_WAVE_CLEAR * this.waves.wave;
        this.score += bonus;
        this.particles.scorePopup(VIEW_WIDTH / 2, 300, `WAVE BONUS +${bonus}`, COLORS.hudGold);
        this.bannerText = this.waves.startWave(this.waves.wave + 1);
        this.bannerTimer = 2.4;
        this.sound.waveHorn();
      }
    } else {
      this.betweenWavesTimer = 0;
    }
  }

  // --- rendering ---

  render() {
    const ctx = this.ctx;
    ctx.save();
    const shake = this.trauma * this.trauma * SHAKE_MAX;
    const offsetX = (Math.random() * 2 - 1) * shake;
    const offsetY = (Math.random() * 2 - 1) * shake;
    ctx.translate(offsetX, offsetY);
    const driftX = this.player ? this.player.x - VIEW_WIDTH / 2 : 0;
    const driftY = this.player ? this.player.y - VIEW_HEIGHT / 2 : 0;
    this.background.draw(ctx, this.time, driftX * 0.2, driftY * 0.2);

    for (const pickup of this.pickups) drawPickup(ctx, pickup, this.time);
    for (const mine of this.mines) drawMine(ctx, mine, this.time);
    for (const asteroid of this.asteroids) drawAsteroid(ctx, asteroid);
    for (const drone of this.drones) drawDrone(ctx, drone, this.time);
    for (const bullet of this.enemyBullets) drawBullet(ctx, bullet);
    for (const bullet of this.bullets) drawBullet(ctx, bullet);
    if (this.player.alive && this.state !== 'title') {
      drawPlayer(ctx, this.player, this.time);
    }
    this.particles.draw(ctx);
    ctx.restore();

    if (this.state === 'playing' || this.state === 'paused') {
      drawHud(ctx, {
        score: this.score,
        best: this.best,
        lives: this.lives,
        wave: this.waves.wave,
        multiplier: this.multiplier,
        comboFrac: this.comboTimer / COMBO_WINDOW,
        bombs: this.bombs,
        shield: this.player.shield,
        lowLives: this.lives === 1,
      });
      if (this.lives === 1) drawLowLivesVignette(ctx, this.time);
    }
    if (this.bannerTimer > 0 && this.state === 'playing') {
      drawWaveBanner(ctx, this.bannerText, Math.min(1, this.bannerTimer));
    }
    if (this.state === 'title') drawTitleScreen(ctx, this.best, this.time);
    if (this.state === 'paused') drawPauseScreen(ctx);
    if (this.state === 'gameover' && this.gameOverStats) {
      drawHud(ctx, {
        score: this.score,
        best: this.best,
        lives: 0,
        wave: this.waves.wave,
        multiplier: 1,
        comboFrac: 0,
        bombs: this.bombs,
        shield: false,
        lowLives: false,
      });
      drawGameOverScreen(ctx, this.gameOverStats);
    }
  }

  frame(dt) {
    if (!this.frozen) {
      this.update(Math.min(dt, 0.05));
    }
    this.render();
    this.input.endFrame();
  }
}
