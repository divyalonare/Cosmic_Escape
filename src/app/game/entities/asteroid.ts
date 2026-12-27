import { GAME_CONFIG } from '../game-config';

export class Asteroid {
  y: number;
  rotation = Math.random() * Math.PI * 2;

  // Generate the silhouette once so the rock keeps its shape while spinning.
  readonly outline = Array.from({ length: 13 }, (_, i) => {
    const angle = i * Math.PI * 2 / 13;
    const distance = 0.76 + Math.random() * 0.24;
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
  });

  constructor(
    readonly x: number,
    readonly radius: number,
    readonly speed: number,
    readonly rotationSpeed: number
  ) {
    this.y = -radius;
  }

  update(seconds: number): void {
    this.y += this.speed * seconds;
    this.rotation += this.rotationSpeed * seconds;
  }

  isOffScreen(): boolean {
    return this.y - this.radius > GAME_CONFIG.height;
  }
}
