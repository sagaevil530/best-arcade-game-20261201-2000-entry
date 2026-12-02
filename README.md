# best-arcade-game-20261201-2000-entry
[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sagaevil530/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sagaevil530/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun **best-arcade-game-20261201-2000** bounty.
Pilot a salvage skiff through a neon asteroid belt: blast splitting shard
asteroids, out-fly hunter drones, dodge drift mines, and vacuum up salvage
cores. Chain kills to raise your combo multiplier — up to x8 — and spend a
nova bomb when the belt closes in.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network request is made; every sound is synthesised live with the
Web Audio API and all art is drawn on canvas.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Fly (thrust with inertia) |
| Mouse | Aim |
| Hold click (or J / Z) | Fire bolts |
| Space | Nova bomb — clears the screen (limited charges) |
| P / Esc | Pause |
| M | Mute |
| R (on game over) | Fly again — restarts are instant |

## The rules, in ten seconds

Shoot rocks, grab gold cores, don't get hit. Shards split into smaller shards
when shot. Drones chase you and shoot back. Mines detonate when you get close.
Kills chained within 2.5 seconds raise your combo multiplier; taking a hit
resets it. Every wave is bigger and faster than the last, and clearing a wave
pays a bonus. Extra life every 10,000 points.

## Screens

- **Title** — NOVA SALVAGE, controls, best score.
- **Play** — score at the top centre, lives as ship icons top left, wave
  number and nova bombs top right, combo meter under the score.
- **Game over** — final score in large gold numerals, plus wave reached,
  kills, accuracy and best combo.

## Files

- `game/index.html` — the page; loads `src/main.js` as a module.
- `game/src/config.js` — tuning constants and palette.
- `game/src/random.js` — seeded RNG for reproducible waves and screenshots.
- `game/src/audio.js` — WebAudio synth SFX and the music loop.
- `game/src/input.js` — keyboard + mouse state.
- `game/src/particles.js` — explosions, thrust, shockwaves, score popups.
- `game/src/entities.js` — factories and drawing for ship, bolts, asteroids,
  drones, mines and pickups.
- `game/src/waves.js` — the wave director and difficulty curve.
- `game/src/render.js` — starfield, nebula, HUD and title/pause/game-over
  screens.
- `game/src/game.js` — the state machine: rules, collisions, scoring, combo.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=`).
- `game/src/main.js` — boot and frame loop.
- `main.ts` — entry program: copies `game/` and `screenshots/` and writes
  `dossier.json` with `vendor/makefun-game.ts`.
- `screenshots/` — 4 real renders of the game's own code (cover first).

## Screenshots

The shots are staged deterministically from the game's own code:

| File | Scene |
| --- | --- |
| `1-cover.jpg` | Mid-combat, wave 1, combo x3 |
| `2-title.jpg` | Title screen |
| `3-wave.jpg` | Wave 4 swarm surge, combo x5 |
| `4-gameover.jpg` | Game over, final score 007340 |

Each was rendered in headless Chromium from `game/index.html?shot=<name>&seed=7`.

## License

MIT — see `LICENSE`.
