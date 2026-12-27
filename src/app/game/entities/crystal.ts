import { GAME_CONFIG } from '../game-config';

export class Crystal {
  readonly radius = GAME_CONFIG.crystal.radius;
  y = -this.radius;
  rotation = 0;

  constructor(public x: number, readonly speed: number) {}

  attract(x: number, y: number, seconds: number): void {
    const distance = Math.hypot(x - this.x, y - this.y);
    if (!distance || distance > 130) return;
    const fraction = Math.min(1, 440 * seconds / distance);
    this.x += (x - this.x) * fraction;
    this.y += (y - this.y) * fraction;
  }

  update(seconds: number): void {
    this.y += this.speed * seconds;
    this.rotation += 1.2 * seconds;
  }
}
