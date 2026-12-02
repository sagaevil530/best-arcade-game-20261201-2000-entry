// Main — boots NOVA SALVAGE, runs the frame loop, and stages a frozen
// screenshot scene when the URL carries ?shot= (see shots.js).

import { Game } from './game.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '20261202', 10) || 20261202;
const shot = params.get('shot');

const game = new Game(canvas, seed);

if (shot) {
  stageShot(game, shot, seed);
  game.render();
} else {
  let last = performance.now();
  function loop(now) {
    const dt = (now - last) / 1000;
    last = now;
    game.frame(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
