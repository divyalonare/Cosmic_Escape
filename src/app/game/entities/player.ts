import { GAME_CONFIG } from '../game-config';

export class Player {
  x = GAME_CONFIG.width / 2;
  y = GAME_CONFIG.height - 80;
  width = GAME_CONFIG.player.width;
  height = GAME_CONFIG.player.height;
  speed = GAME_CONFIG.player.speed;
  lives = GAME_CONFIG.player.lives;
  protectionLeft = 0;

  takeHit(): boolean {
    if (this.protectionLeft > 0 || this.lives === 0) return false;
    this.lives--;
    this.protectionLeft = this.lives ? GAME_CONFIG.player.protectionSeconds : 0;
    return true;
  }

  updateProtection(seconds: number): void {
    this.protectionLeft = Math.max(0, this.protectionLeft - seconds);
  }

  move(direction: number, deltaTime: number): void {
    const nextX = this.x + direction * this.speed * deltaTime;
    // Keep both wings inside the canvas, since x is the ship's center.
    const halfWidth = this.width / 2;
    this.x = Math.max(halfWidth, Math.min(GAME_CONFIG.width - halfWidth, nextX));
  }
}
