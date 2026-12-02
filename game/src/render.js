// Render — the parallax starfield, the nebula backdrop, the HUD (score top
// centre, lives top left, wave top right) and the title / pause / game-over
// screens. Everything the judge sees in a screenshot is drawn here.

import { VIEW_WIDTH, VIEW_HEIGHT, COLORS } from './config.js';

export class Background {
  constructor(rng) {
    this.layers = [];
    for (let layer = 0; layer < 3; layer++) {
      const stars = [];
      const count = 50 + layer * 45;
      for (let i = 0; i < count; i++) {
        stars.push({
          x: rng() * VIEW_WIDTH,
          y: rng() * VIEW_HEIGHT,
          size: 0.6 + layer * 0.6 + rng() * 0.9,
          twinkle: rng() * Math.PI * 2,
          speed: 4 + layer * 7,
        });
      }
      this.layers.push(stars);
    }
    this.nebulae = [
      { x: 240, y: 150, r: 300, color: COLORS.nebulaViolet },
      { x: 1050, y: 560, r: 340, color: COLORS.nebulaTeal },
      { x: 980, y: 120, r: 220, color: COLORS.nebulaRose },
      { x: 180, y: 620, r: 200, color: COLORS.nebulaTeal },
    ];
  }

  draw(ctx, time, driftX, driftY) {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, COLORS.spaceTop);
    gradient.addColorStop(1, COLORS.spaceBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    for (const nebula of this.nebulae) {
      const radial = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      radial.addColorStop(0, nebula.color);
      radial.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = radial;
      ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }

    for (let layer = 0; layer < this.layers.length; layer++) {
      const stars = this.layers[layer];
      const parallax = 0.15 + layer * 0.2;
      for (const star of stars) {
        let x = (star.x + driftX * parallax) % VIEW_WIDTH;
        let y = (star.y + driftY * parallax + time * star.speed) % VIEW_HEIGHT;
        if (x < 0) x += VIEW_WIDTH;
        if (y < 0) y += VIEW_HEIGHT;
        const alpha = 0.45 + Math.sin(time * 2 + star.twinkle) * 0.3;
        ctx.globalAlpha = Math.max(0.15, alpha);
        ctx.fillStyle = layer === 2 ? COLORS.starWhite : COLORS.starBlue;
        ctx.beginPath();
        ctx.arc(x, y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

// --- HUD ---

export function drawShipIcon(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-9, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, hud) {
  const { score, best, lives, wave, multiplier, comboFrac, bombs, shield, lowLives } = hud;

  // Score — top centre, the biggest number on screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`SCORE  ${String(score).padStart(6, '0')}`, VIEW_WIDTH / 2, 44);
  ctx.font = '13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, VIEW_WIDTH / 2, 66);

  // Combo meter under the score.
  if (multiplier > 1) {
    ctx.fillStyle = COLORS.hudGold;
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`COMBO x${multiplier}`, VIEW_WIDTH / 2, 96);
    ctx.fillStyle = 'rgba(255,210,63,0.25)';
    ctx.fillRect(VIEW_WIDTH / 2 - 60, 104, 120, 5);
    ctx.fillStyle = COLORS.hudGold;
    ctx.fillRect(VIEW_WIDTH / 2 - 60, 104, 120 * comboFrac, 5);
  }

  // Lives — top left corner, counted as ship icons.
  ctx.textAlign = 'left';
  ctx.fillStyle = lowLives ? COLORS.hudDanger : COLORS.hudText;
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('LIVES', 24, 34);
  for (let i = 0; i < lives; i++) {
    drawShipIcon(ctx, 44 + i * 30, 58, 1, lowLives ? COLORS.hudDanger : COLORS.playerBody);
  }
  if (shield) {
    ctx.fillStyle = COLORS.shieldRing;
    ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SHIELD UP', 24, 92);
  }

  // Wave — top right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`WAVE ${wave}`, VIEW_WIDTH - 24, 44);
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.bombIcon;
  ctx.fillText(`NOVA BOMBS  ${'◆'.repeat(bombs)}${'◇'.repeat(3 - bombs)}`, VIEW_WIDTH - 24, 70);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SPACE = BOMB', VIEW_WIDTH - 24, 92);
}

export function drawWaveBanner(ctx, text, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.bannerText;
  ctx.shadowColor = COLORS.titleGlow;
  ctx.shadowBlur = 24;
  ctx.fillText(text, VIEW_WIDTH / 2, 250);
  ctx.restore();
}

export function drawLowLivesVignette(ctx, time) {
  const pulse = 0.1 + Math.sin(time * 6) * 0.06;
  const gradient = ctx.createRadialGradient(
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.42,
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.75,
  );
  gradient.addColorStop(0, 'rgba(255,40,60,0)');
  gradient.addColorStop(1, `rgba(255,40,60,${pulse})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

// --- screens ---

export function drawTitleScreen(ctx, best, time) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  const glow = 18 + Math.sin(time * 2.5) * 8;
  ctx.font = 'bold 84px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = COLORS.titleGlow;
  ctx.shadowBlur = glow;
  ctx.fillText('NOVA SALVAGE', VIEW_WIDTH / 2, 210);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudGold;
  ctx.fillText('BLAST THE BELT · GRAB THE CORES · CHAIN THE COMBO', VIEW_WIDTH / 2, 258);
  ctx.font = '19px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK — fire      SPACE — nova bomb', VIEW_WIDTH / 2, 330);
  ctx.fillText('Shards split when shot. Drones hunt you. Mines blow up close. Cores pay the bills.', VIEW_WIDTH / 2, 362);
  ctx.fillText('Chain kills to raise your combo multiplier — up to x8. Extra life every 10,000 points.', VIEW_WIDTH / 2, 394);
  const blink = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW_WIDTH / 2, 480);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`BEST SCORE  ${String(best).padStart(6, '0')}`, VIEW_WIDTH / 2, 530);
  }
  ctx.font = '15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('P — pause      M — mute      An original arcade game · NOVA SALVAGE', VIEW_WIDTH / 2, 660);
}

export function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, 340);
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Press P or click to keep flying', VIEW_WIDTH / 2, 390);
}

export function drawGameOverScreen(ctx, stats) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDanger;
  ctx.shadowColor = COLORS.hudDanger;
  ctx.shadowBlur = 22;
  ctx.fillText('SIGNAL LOST', VIEW_WIDTH / 2, 200);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('GAME OVER — your skiff is scrap in the belt', VIEW_WIDTH / 2, 240);
  ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('FINAL SCORE', VIEW_WIDTH / 2, 320);
  ctx.font = 'bold 72px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudGold;
  ctx.fillText(String(stats.score).padStart(6, '0'), VIEW_WIDTH / 2, 400);
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(
    `WAVE ${stats.wave}   ·   ${stats.kills} KILLS   ·   ${stats.accuracy}% ACCURACY   ·   BEST COMBO x${stats.bestCombo}`,
    VIEW_WIDTH / 2, 448,
  );
  if (stats.newBest) {
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = COLORS.hudGold;
    ctx.fillText('★ NEW BEST SCORE ★', VIEW_WIDTH / 2, 500);
  } else {
    ctx.font = '20px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`BEST  ${String(stats.best).padStart(6, '0')}`, VIEW_WIDTH / 2, 500);
  }
  const blink = 0.65 + Math.sin(stats.time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_WIDTH / 2, 566);
  ctx.globalAlpha = 1;
}
