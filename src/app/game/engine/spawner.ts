import { Asteroid } from '../entities/asteroid';
import { GAME_CONFIG, LEVELS } from '../game-config';
import { Crystal } from '../entities/crystal';
import { kinds, PowerKind, PowerUp } from '../entities/power-up';

function between(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export class Spawner {
  // Start immediately, then count down in game time, not wall-clock time.
  private remaining = 0;
  private crystalRemaining = GAME_CONFIG.crystal.spawnInterval;
  private nextPower = 4;
  private pool: PowerKind[] = [];

  spawnPower(seconds: number, lives: number): PowerUp | undefined {
    this.nextPower -= seconds;
    if (this.nextPower > 0) return;
    this.nextPower += 7;
    // Draw without replacement. Keep hearts out of the pool at full health.
    this.pool = this.pool.filter(kind => kind !== 'life' || lives < GAME_CONFIG.player.lives);
    if (!this.pool.length) {
      this.pool = kinds.filter(kind => kind !== 'life' || lives < GAME_CONFIG.player.lives);
    }
    const index = Math.floor(Math.random() * this.pool.length);
    const [kind] = this.pool.splice(index, 1);
    return new PowerUp(kind, between(24, GAME_CONFIG.width - 24));
  }

  spawnCrystal(seconds: number): Crystal | undefined {
    this.crystalRemaining -= seconds;
    if (this.crystalRemaining > 0) return;
    const { radius, minSpeed, maxSpeed, spawnInterval } = GAME_CONFIG.crystal;
    this.crystalRemaining += spawnInterval;
    return new Crystal(between(radius, GAME_CONFIG.width - radius), between(minSpeed, maxSpeed));
  }

  update(seconds: number, level: number, active: Asteroid[], playerY: number): Asteroid | undefined {
    const config = LEVELS[level - 1];
    this.remaining = Math.min(this.remaining, config.interval);
    this.remaining -= seconds;
    if (this.remaining > 0) return;

    this.remaining += config.interval;
    const radius = between(GAME_CONFIG.asteroid.minRadius, GAME_CONFIG.asteroid.maxRadius);
    // Faster rocks can catch slower ones. Check their arrival at the ship's row.
    const speed = between(config.minSpeed, config.maxSpeed);
    const arrival = (playerY + radius) / speed;
    const { hitRadius, width } = GAME_CONFIG.player;
    const nearby = active.filter(rock => {
      const separation = Math.abs((playerY - rock.y) / rock.speed - arrival);
      return separation < (radius + hitRadius) / speed + (rock.radius + hitRadius) / rock.speed + 0.2;
    });
    if (nearby.length >= 2) return;
    const gap = radius + (nearby[0]?.radius ?? 0) + 2 * hitRadius + width;
    let x = between(radius, GAME_CONFIG.width - radius);
    if (nearby.length && Math.abs(x - nearby[0].x) < gap) {
      // Separate simultaneous threats so the ship has a passage between them.
      x = nearby[0].x < GAME_CONFIG.width / 2
        ? between(nearby[0].x + gap, GAME_CONFIG.width - radius)
        : between(radius, nearby[0].x - gap);
    }
    const spin = between(0.35, 1.1) * (Math.random() < 0.5 ? -1 : 1);
    return new Asteroid(x, radius, speed, spin);
  }
}
