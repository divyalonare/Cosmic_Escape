import type { Player } from '../entities/player';
import { GAME_CONFIG } from '../game-config';

export function hitsPlayer(player: Player, item: { x: number; y: number; radius: number }): boolean {
  const distance = Math.hypot(player.x - item.x, player.y - item.y);
  return distance <= GAME_CONFIG.player.hitRadius + item.radius;
}
