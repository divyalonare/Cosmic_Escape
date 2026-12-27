import { Player } from '../entities/player';
import { GAME_CONFIG } from '../game-config';
import { POWERS, PowerUp } from '../entities/power-up';
import type { Crystal } from '../entities/crystal';
import { Asteroid } from '../entities/asteroid';

// The same hull is drawn at two scales on the menu and during flight.
export function drawShip(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const paint = (color: string, path: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  };

  paint('#101116', 'M0 -25 L7 0 L20 15 V24 L0 17 L-20 24 V15 L-7 0Z');
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    paint('#c89768', 'M2 17 L4 33 L6 17Z M10 17 L11 26 L12 17Z');
    paint('#f2dbac', 'M3 18 L4 26 L5 18Z');
    paint('#b6afa1', 'M4 -2 L20 15 V21 L5 15Z');
    paint('#47525f', 'M6 6 L19 18 L6 14Z');
    paint('#c89768', 'M17 10 L20 14 V23 L17 20Z');
    paint('#24394c', 'M8 1 L11 -2 L13 7 V18 H8Z');
    paint('#e2d4bb', 'M9 2 L11 -2 V14 L9 13Z');
    paint('#c89768', 'M8 12 H13 V15 H8Z');
    paint(side === 1 ? '#bdb9b2' : '#f0e5cf', 'M0 -25 Q7 -13 7 12 L5 18 H0Z');
    paint('#594435', 'M5 2 L6 14 L3 17Z');
    ctx.restore();
  }
  paint('#0f1931', 'M0 -15 Q5 -7 3 0 L0 3 L-3 0 Q-5 -7 0 -15Z');
  paint('#587099', 'M0 -13 L-2 -2 L2 -4Z');
  paint('#c89768', 'M0 4 L2 15 H-2Z');
  ctx.restore();
}

export class Renderer {
  constructor(private ctx: CanvasRenderingContext2D) {}

  drawBackground(): void {
    // Only clear the moving layer. The sky is painted once behind it.
    this.ctx.clearRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
  }

  drawAsteroid(rock: Asteroid): void {
    const c = this.ctx;
    c.save();
    c.translate(rock.x, rock.y);
    c.scale(rock.radius, rock.radius);
    c.rotate(rock.rotation);

    // Keep the sunlight at the upper left as the surface turns.
    const angle = -rock.rotation - Math.PI * 0.75;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const light = c.createLinearGradient(dx, dy, -dx, -dy);
    light.addColorStop(0, '#e2d4bb');
    light.addColorStop(0.28, '#9b8b7c');
    light.addColorStop(0.63, '#535964');
    light.addColorStop(1, '#232a38');

    c.beginPath();
    for (const point of rock.outline) c.lineTo(point.x, point.y);
    c.closePath();
    c.fillStyle = light;
    c.fill();
    c.lineWidth = 0.035;
    c.strokeStyle = '#c9b188cc';
    c.stroke();
    c.clip();

    for (const [x, y, radius] of [[-.3, -.19, .26], [.36, -.32, .14], [.21, .35, .2], [-.42, .42, .08]]) {
      c.beginPath();
      c.arc(x, y, radius, 0, 2 * Math.PI);
      c.fillStyle = '#10111660';
      c.fill();
      c.beginPath();
      c.arc(x, y, radius, angle + 2, angle + 4.28);
      c.strokeStyle = '#e2d4bb77';
      c.stroke();
    }
    c.restore();
  }

  drawCrystal(item: Crystal): void {
    const c = this.ctx;
    c.save();
    c.translate(item.x, item.y);
    c.rotate(item.rotation);
    c.scale(item.radius, item.radius);
    c.shadowColor = '#c9b18888';
    c.shadowBlur = 10;
    c.fillStyle = '#e2bd78';
    c.fill(new Path2D('M0 -1.15 L.83 0 L0 1.15 L-.83 0Z'));
    c.shadowBlur = 0;
    c.fillStyle = '#fff0bf';
    c.fill(new Path2D('M0 -1.15 L0 0 L-.83 0Z'));
    c.fillStyle = '#a96f40';
    c.fill(new Path2D('M0 0 L.83 0 L0 1.15Z'));
    c.restore();
  }

  drawPower(item: PowerUp): void {
    const c = this.ctx;
    const power = POWERS[item.kind];
    c.save();
    c.translate(item.x, item.y);
    c.beginPath();
    c.arc(0, 0, item.radius, 0, 2 * Math.PI);
    c.fillStyle = '#101929';
    c.fill();
    c.strokeStyle = power.color;
    c.lineWidth = 1.5;
    c.stroke();
    c.lineJoin = 'round';
    const icon = new Path2D(power.path);
    c.fillStyle = power.color + '40';
    c.fill(icon);
    c.stroke(icon);
    c.restore();
  }

  drawBurst(x: number, y: number, progress: number, label: string): void {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.globalAlpha = 1 - progress;
    c.fillStyle = '#e2bd78';
    c.font = 'bold 13px system-ui';
    c.textAlign = 'center';
    const margin = c.measureText(label).width / 2 + 3;
    c.fillText(label, Math.max(margin - x, Math.min(0, GAME_CONFIG.width - margin - x)), -18 - progress * 25);
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5);
      c.fillStyle = i % 2 ? '#c89768' : '#e2d4bb';
      c.fillRect(9 + progress * (i % 2 ? 25 : 35), -1, 4, 2);
    }
    c.restore();
  }

  drawPlayer(player: Player, shield: boolean): void {
    if (player.lives === 0) return;
    if (shield || player.protectionLeft > 0) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = shield ? 1 : Math.min(1, player.protectionLeft * 3);
      c.beginPath();
      c.arc(player.x, player.y, 31, 0, 2 * Math.PI);
      c.fillStyle = shield ? '#a7cedb29' : '#c8976829';
      c.fill();
      c.strokeStyle = shield ? '#a7cedb' : '#c89768';
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
    }
    drawShip(this.ctx, player.x, player.y, player.width / 40);
  }
}
