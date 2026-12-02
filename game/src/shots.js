// Shots — deterministic staging for the entry's screenshots. A query string
// like ?shot=play&seed=7 puts the game into a fixed, lively scene and then
// freezes it, so a headless browser captures the same frame every time.
// Live play never uses this: it only runs when ?shot= is in the URL.

import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { makeRandom, range } from './random.js';
import { createAsteroid, createDrone, createMine, createPickup } from './entities.js';

function simulate(game, seconds, fireAt) {
  // Staging must never kill the player: hold invulnerability through the
  // simulation, then the caller sets the exact lives/state for the shot.
  game.player.invuln = 9999;
  const steps = Math.round(seconds * 60);
  for (let step = 0; step < steps; step++) {
    if (fireAt && step % fireAt === 0) {
      game.input.mouseDown = true;
    } else {
      game.input.mouseDown = false;
    }
    game.frame(1 / 60);
  }
  game.input.mouseDown = false;
  game.player.invuln = 0;
}

function scatterField(game, rng, asteroids, drones, mines, cores) {
  for (let i = 0; i < asteroids; i++) {
    const size = i % 3 === 0 ? 'big' : i % 3 === 1 ? 'medium' : 'small';
    game.asteroids.push(createAsteroid(rng, size,
      range(rng, 90, VIEW_WIDTH - 90), range(rng, 120, VIEW_HEIGHT - 120), 0.8));
  }
  for (let i = 0; i < drones; i++) {
    game.drones.push(createDrone(rng,
      range(rng, 150, VIEW_WIDTH - 150), range(rng, 120, VIEW_HEIGHT - 200), 0.8));
  }
  for (let i = 0; i < mines; i++) {
    game.mines.push(createMine(rng,
      range(rng, 150, VIEW_WIDTH - 150), range(rng, 150, VIEW_HEIGHT - 150)));
  }
  for (let i = 0; i < cores; i++) {
    game.pickups.push(createPickup('core',
      range(rng, 150, VIEW_WIDTH - 150), range(rng, 150, VIEW_HEIGHT - 150)));
  }
}

export function stageShot(game, shot, seed) {
  const rng = makeRandom(seed);
  game.rng = rng;
  game.waves.rng = rng;

  if (shot === 'start') {
    // Title screen over the drifting belt, untouched.
    game.frozen = true;
    return;
  }

  if (shot === 'play') {
    game.startGame();
    game.sound.stopMusic();
    game.input.mouseX = 900;
    game.input.mouseY = 300;
    scatterField(game, rng, 7, 2, 1, 3);
    simulate(game, 5, 9);
    game.state = 'playing';
    game.player.alive = true;
    game.lives = 3;
    game.score = 1250;
    game.multiplier = 3;
    game.combo = 9;
    game.comboTimer = 1.8;
    game.bestCombo = 3;
    game.bombs = 2;
    game.bannerText = '';
    game.bannerTimer = 0;
    game.particles.explosion(900, 300, '#ff9a5c', 22, 260);
    game.particles.explosion(420, 480, '#ff4fd8', 18, 240);
    game.frame(1 / 60);
    game.frozen = true;
    return;
  }

  if (shot === 'wave') {
    game.startGame();
    game.sound.stopMusic();
    game.waves.startWave(4);
    game.input.mouseX = 760;
    game.input.mouseY = 330;
    scatterField(game, rng, 9, 4, 3, 2);
    simulate(game, 7, 8);
    game.state = 'playing';
    game.player.alive = true;
    game.player.x = 640;
    game.player.y = 360;
    game.player.vx = 0;
    game.player.vy = 0;
    game.score = 4860;
    game.multiplier = 5;
    game.combo = 17;
    game.comboTimer = 2.1;
    game.bestCombo = 5;
    game.lives = 2;
    game.bombs = 1;
    game.bannerText = 'WAVE 4 — SWARM SURGE';
    game.bannerTimer = 1.4;
    game.particles.explosion(760, 330, '#ff9a5c', 26, 300);
    game.particles.explosion(300, 200, '#ff4fd8', 20, 260);
    game.frame(1 / 60);
    game.frozen = true;
    return;
  }

  if (shot === 'end') {
    game.startGame();
    game.sound.stopMusic();
    scatterField(game, rng, 6, 1, 1, 0);
    simulate(game, 4, 10);
    // Force the final blow deterministically, whatever the simulation did.
    game.state = 'playing';
    game.player.alive = true;
    game.player.invuln = 0;
    game.player.shield = false;
    game.score = 7340;
    game.kills = 41;
    game.shotsFired = 210;
    game.shotsHit = 129;
    game.bestCombo = 6;
    game.lives = 1;
    game.playerHit();
    game.frame(1 / 60);
    game.frozen = true;
    return;
  }

  // Unknown shot name: leave the title screen up.
  game.frozen = true;
}
