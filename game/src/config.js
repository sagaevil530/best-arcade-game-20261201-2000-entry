// NOVA SALVAGE — tuning constants and palette.
// One place for every number the rest of the game reads, so the difficulty
// curve and the look can be tuned without touching the logic files.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// --- player ship ---
export const PLAYER_RADIUS = 15;
export const PLAYER_THRUST = 620;
export const PLAYER_DRAG = 0.92;
export const PLAYER_MAX_SPEED = 430;
export const PLAYER_FIRE_INTERVAL = 0.14;
export const BULLET_SPEED = 760;
export const BULLET_RADIUS = 4;
export const BULLET_LIFETIME = 0.9;
export const INVULN_AFTER_HIT = 2.2;
export const MAX_LIVES = 5;
export const START_LIVES = 3;
export const START_BOMBS = 1;
export const MAX_BOMBS = 3;

// --- scoring ---
export const SCORE_ASTEROID_SMALL = 50;
export const SCORE_ASTEROID_MEDIUM = 100;
export const SCORE_ASTEROID_BIG = 150;
export const SCORE_DRONE = 200;
export const SCORE_MINE = 150;
export const SCORE_CORE = 50;
export const SCORE_WAVE_CLEAR = 250;
export const EXTRA_LIFE_EVERY = 10000;
export const COMBO_WINDOW = 2.5;
export const COMBO_PER_STEP = 4;
export const MAX_MULTIPLIER = 8;

// --- enemies ---
export const ASTEROID_SPEED_BASE = 55;
export const ASTEROID_SPEED_WAVE = 7;
export const DRONE_SPEED_BASE = 95;
export const DRONE_SPEED_WAVE = 9;
export const DRONE_FIRE_INTERVAL = 2.1;
export const ENEMY_BULLET_SPEED = 260;
export const MINE_TRIGGER_RADIUS = 110;
export const MINE_BLAST_RADIUS = 130;

// --- waves ---
export const WAVE_SPAWN_START = 1.5;
export const WAVE_SPAWN_MIN = 0.45;
export const WAVE_SPAWN_STEP = 0.09;

// --- juice ---
export const SHAKE_MAX = 16;
export const PARTICLE_CAP = 420;

// --- palette (neon salvage belt) ---
export const COLORS = {
  spaceTop: '#070d24',
  spaceBottom: '#04060f',
  nebulaViolet: 'rgba(124, 77, 255, 0.20)',
  nebulaTeal: 'rgba(45, 212, 191, 0.14)',
  nebulaRose: 'rgba(255, 77, 141, 0.10)',
  starWhite: '#e8f4ff',
  starBlue: '#9fd8ff',
  playerBody: '#4df3ff',
  playerCore: '#ffffff',
  playerFlame: '#ffb347',
  bullet: '#bdf6ff',
  asteroidFill: '#3a2b26',
  asteroidEdge: '#ff9a5c',
  asteroidCrater: '#241a16',
  droneBody: '#ff4fd8',
  droneEye: '#ffe14d',
  mineBody: '#ffd23f',
  mineSpike: '#fff3b0',
  coreFill: '#ffd23f',
  coreEdge: '#fff3b0',
  shieldRing: '#7dd3fc',
  bombIcon: '#c084fc',
  hudText: '#eaf6ff',
  hudDim: '#8fb3d9',
  hudDanger: '#ff5d73',
  hudGold: '#ffd23f',
  bannerText: '#ffffff',
  titleGlow: '#4df3ff',
  enemyBullet: '#ff7ad9',
};
