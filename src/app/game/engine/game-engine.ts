import { Player } from '../entities/player';
import { Renderer } from './renderer';
import { Asteroid } from '../entities/asteroid';
import { Spawner } from './spawner';
import { hitsPlayer } from './collision';
import { Crystal } from '../entities/crystal';
import { GAME_CONFIG, levelAt } from '../game-config';
import { ActivePower, POWERS, PowerKind, PowerUp } from '../entities/power-up';

export interface FlightStats {
  active: ActivePower[];
  level: number;
  score: number;
  seconds: number;
  crystals: number;
}

export class GameEngine {

  private player = new Player();
  private spawner = new Spawner();
  private asteroids: Asteroid[] = [];
  private crystals: Crystal[] = [];
  private elapsed = 0;
  private collected = 0;
  private bursts: { x: number; y: number; age: number; label: string }[] = [];
  private pickups: PowerUp[] = [];
  private expires = new Map<PowerKind, number>();
  private bonus = 0;

  private renderer: Renderer;

  private animationId = 0;
  private lastTime = 0;

  private direction = 0;
  private running = false;

  constructor(ctx: CanvasRenderingContext2D, private onLivesChange: (lives: number) => void,
              private onStats: (stats: FlightStats) => void,
              private onFinish: () => void,
              private onPowerCollected: () => void) {
    this.renderer = new Renderer(ctx);
  }

  start(): void {

    if (this.running) return;

    this.player = new Player();
    this.asteroids = [];
    this.crystals = [];
    this.bursts = [];
    this.pickups = [];
    this.expires.clear();
    this.bonus = 0;
    this.elapsed = this.collected = 0;
    this.publishStats();
    this.spawner = new Spawner();
    this.onLivesChange(this.player.lives);

    this.running = true;
    this.lastTime = performance.now();

    this.animationId =
      requestAnimationFrame(this.gameLoop);
  }

  private gameLoop = (currentTime: number): void => {

    if (!this.running) return;

    const deltaTime = Math.max(
      0,
      Math.min((currentTime - this.lastTime) / 1000, 0.05)
    );

    this.lastTime = currentTime;

    this.update(deltaTime);

    this.render();
    if (this.player.lives === 0) {
      this.stop();
      this.onFinish();
      return;
    }

    this.animationId =
      requestAnimationFrame(this.gameLoop);
  };

  private publishStats(): void {
    const seconds = Math.floor(this.elapsed);
    const score = seconds * GAME_CONFIG.pointsPerSecond + this.collected * GAME_CONFIG.crystal.points;
    const active = Array.from(this.expires, ([kind, end]) => ({ kind, seconds: Math.ceil(end - this.elapsed) }));
    this.onStats({ seconds, score: score + this.bonus, crystals: this.collected, level: levelAt(seconds), active });
  }

  private updatePowers(delta: number): boolean {
    let changed = false;
    for (const [kind, end] of this.expires) {
      const remaining = end - this.elapsed;
      if (remaining <= 0) this.expires.delete(kind);
      if (remaining <= 0 || Math.ceil(remaining) !== Math.ceil(remaining + delta)) changed = true;
    }
    const next = this.spawner.spawnPower(delta, this.player.lives);
    if (next) this.pickups.push(next);
    this.pickups = this.pickups.filter(item => {
      item.update(delta);
      if (item.y - item.radius > GAME_CONFIG.height) return false;
      if (!hitsPlayer(this.player, item)) return true;
      const power = POWERS[item.kind];
      this.onPowerCollected();
      if (item.kind === 'life') {
        this.player.lives = Math.min(GAME_CONFIG.player.lives, this.player.lives + 1);
        this.onLivesChange(this.player.lives);
      } else {
        this.expires.set(item.kind, this.elapsed + power.seconds);
      }
      this.bursts.push({ x: item.x, y: item.y, age: 0, label: power.name });
      changed = true;
      return false;
    });
    return changed;
  }

  private update(deltaTime: number): void {
    const previousSeconds = Math.floor(this.elapsed);
    const previousCount = this.collected;
    this.elapsed += deltaTime;
    // Award a bonus only for second boundaries crossed while double score was live.
    if (previousSeconds < Math.floor(this.elapsed) && (this.expires.get('double') ?? 0) >= previousSeconds + 1) {
      this.bonus += GAME_CONFIG.pointsPerSecond;
    }

    this.player.move(this.direction, deltaTime);
    this.player.updateProtection(deltaTime);
    const powersChanged = this.updatePowers(deltaTime);
    const rockDelta = this.expires.has('slow') ? deltaTime / 2 : deltaTime;
    const incoming = this.spawner.update(rockDelta, levelAt(this.elapsed), this.asteroids, this.player.y);
    if (incoming) this.asteroids.push(incoming);

    for (const asteroid of this.asteroids) asteroid.update(rockDelta);
    this.asteroids = this.asteroids.filter(rock => {
      if (rock.isOffScreen()) return false;
      if (!hitsPlayer(this.player, rock)) return true;
      if (!this.expires.has('shield') && this.player.takeHit()) this.onLivesChange(this.player.lives);
      return false;
    });

    for (const burst of this.bursts) burst.age += deltaTime;
    this.bursts = this.bursts.filter(burst => burst.age < 0.45);
    const crystal = this.spawner.spawnCrystal(deltaTime);
    if (crystal) this.crystals.push(crystal);
    this.crystals = this.crystals.filter(item => {
      item.update(deltaTime);
      if (this.expires.has('magnet')) item.attract(this.player.x, this.player.y, deltaTime);
      if (item.y - item.radius > GAME_CONFIG.height) return false;
      if (!this.player.lives || !hitsPlayer(this.player, item)) return true;
      this.collected++;
      const points = GAME_CONFIG.crystal.points;
      const extra = this.expires.has('double') ? points : 0;
      this.bonus += extra;
      this.bursts.push({ x: item.x, y: item.y, age: 0, label: '+' + (points + extra) });
      return false;
    });
    if (powersChanged || previousSeconds !== Math.floor(this.elapsed) || previousCount !== this.collected) {
      this.publishStats();
    }
  }

  private render(): void {

    this.renderer.drawBackground();
    for (const asteroid of this.asteroids) this.renderer.drawAsteroid(asteroid);
    for (const crystal of this.crystals) this.renderer.drawCrystal(crystal);
    for (const item of this.pickups) this.renderer.drawPower(item);
    for (const burst of this.bursts) this.renderer.drawBurst(burst.x, burst.y, burst.age / 0.45, burst.label);

    this.renderer.drawPlayer(this.player, this.expires.has('shield'));
  }

  setDirection(direction: number): void {

    this.direction = direction;
  }

  stop(): void {

    this.running = false;

    this.direction = 0;

    cancelAnimationFrame(this.animationId);
  }

}
