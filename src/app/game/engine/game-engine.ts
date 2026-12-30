import {FrameClock} from '../display';
import { Player } from '../entities/player';
import { Renderer } from './renderer';
import { Asteroid } from '../entities/asteroid';
import { Spawner } from './spawner';
import { hitsPlayer } from './collision';
import { Crystal } from '../entities/crystal';
import { GAME_CONFIG, levelAt } from '../game-config';
import { ActivePower, POWERS, PowerKind, PowerUp } from '../entities/power-up';

import { archives, Mission } from '../mission';
export interface FlightStats {
  defeated?: number;
  scanner?: string;
  fuel?: number;
  objective?: string;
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

  readonly clock=new FrameClock();
  private animationId = 0;
  private lastTime = 0;

  private direction = 0;
  private tapSeconds = 0;
  private tapDirection = 0;

  // Keep short keystrokes visible even when both events land between frames.
  beginKeyPress(direction: number) {
    if (!this.running) return;
    this.tapDirection = direction;
    this.tapSeconds = direction ? .05 : 0;
  }

  cancelKeyPress() { this.tapSeconds = 0; }
  private running = false;

  constructor(ctx: CanvasRenderingContext2D, private onLivesChange: (lives: number) => void,
              private onStats: (stats: FlightStats) => void,
              private onFinish: () => void,
              private onPowerCollected: () => void) {
    this.renderer = new Renderer(ctx);
  }

  mission?: Mission;

  start(animated = true, missionId = 0): void {

    if (this.running) return;

    this.mission = missionId ? new Mission(missionId) : undefined;
    this.renderer.animated = animated;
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

    this.resume();
  }

  resume(): void {
    if (this.running || !this.player.lives) return;
    this.running = true;
    this.lastTime = performance.now();

    this.animationId =
      requestAnimationFrame(this.gameLoop);
  }

  private gameLoop = (currentTime: number): void => {

    if (!this.running) return;

    if(!this.clock.due(currentTime)){this.animationId=requestAnimationFrame(this.gameLoop);return;}
    const deltaTime = Math.max(
      0,
      Math.min((currentTime - this.lastTime) / 1000, 0.05)
    );

    this.lastTime = currentTime;

    this.update(deltaTime);

    this.render();
    if (this.player.lives === 0 || this.mission?.done) {
      this.stop();
      this.onFinish();
      return;
    }

    this.animationId =
      requestAnimationFrame(this.gameLoop);
  };

  scan() {
    if (!this.running || !(this.mission?.combat ? this.mission.emp() : this.mission?.scan())) return false;
    this.publishStats();
    return true;
  }

  private publishStats(): void {
    const seconds = Math.floor(this.elapsed);
    const score = seconds * GAME_CONFIG.pointsPerSecond + this.collected * GAME_CONFIG.crystal.points;
    const active = Array.from(this.expires, ([kind, end]) => ({ kind, seconds: Math.ceil(end - this.elapsed) }));
    const objective = this.mission ? {objective: this.mission.objective(this.collected) + ' · ' + this.mission.remaining + 's'} : {};
    const tank = this.mission?.id === 4 ? {fuel: Math.ceil(this.mission.fuel)} : {};
    const m = this.mission;
    const scanner = m?.combat ? {defeated:m.combat.kills, scanner: m.cooldown > 0 ? 'EMP ' + Math.ceil(m.cooldown) + 's' : 'EMP [E]'} : m?.id === 5 ? { scanner: m.scanTime > 0 ? 'Scanning ' + Math.ceil(m.scanTime) + 's'
      : m.cooldown > 0 ? 'Recharge ' + Math.ceil(m.cooldown) + 's' : 'Scan [S]' } : {};
    this.onStats({ ...scanner, ...tank, ...objective, seconds, score: score + this.bonus, crystals: this.collected, level: levelAt(seconds), active });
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

    const pulse = Math.min(this.tapSeconds, deltaTime);
    this.tapSeconds -= pulse;
    if (this.direction) this.player.move(this.direction, deltaTime);
    else if (pulse) this.player.move(this.tapDirection, pulse);
    this.player.updateProtection(deltaTime);
    const powersChanged = this.updatePowers(deltaTime);
    const rockDelta = this.expires.has('slow') ? deltaTime / 2 : deltaTime;
    const lunar = this.mission?.id === 4;
    const outpost = this.mission?.id === 5;
    const incoming = this.mission?.combat || lunar && this.elapsed >= 55 ? undefined : this.spawner.update(rockDelta, lunar ? 1 : levelAt(this.elapsed), this.asteroids, this.player.y);
    if (incoming && outpost) incoming.kind = Math.random() < .5 ? 'node' : 'satellite';
    if (incoming && lunar) {
      if (this.elapsed >= 45 && this.asteroids.every(r => r.kind !== 'wreck')) {
        incoming.kind = 'wreck';
        incoming.radius = 36;
        incoming.x = Math.max(42, Math.min(318, incoming.x));
        incoming.y = -40;
      } else if (this.elapsed >= 30 && Math.random() < .55) {
        incoming.drift = incoming.x < 180 ? 42 : -42;
      } else if (this.elapsed >= 15) incoming.kind = 'satellite';
    }
    if (incoming) this.asteroids.push(incoming);

    for (const asteroid of this.asteroids) asteroid.update(rockDelta);
    this.asteroids = this.asteroids.filter(rock => {
      if (rock.isOffScreen()) return false;
      if (!hitsPlayer(this.player, rock)) return true;
      if (!this.expires.has('shield') && this.player.takeHit()) {
        if (this.mission) this.mission.damaged = true;
        this.onLivesChange(this.player.lives);
      }
      return false;
    });

    for (const burst of this.bursts) burst.age += deltaTime;
    this.bursts = this.bursts.filter(burst => burst.age < 0.45);
    const crystal = this.mission?.combat || lunar || outpost ? undefined : this.spawner.spawnCrystal(deltaTime);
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
    const files = this.mission?.fragments;
    const recharge = Math.ceil(this.mission?.cooldown ?? 0);
    const cells = this.mission?.cells;
    const before = this.mission?.rescued;
    const lives = this.player.lives;
    const kills = this.mission?.combat?.kills;
    const progress = this.mission?.combat?.progress;
    this.mission?.update(deltaTime, this.elapsed, this.player, this.collected, this.expires.has('shield'));
    if (lives !== this.player.lives) this.onLivesChange(this.player.lives);
    const rescued = this.mission?.rescued !== before;
    if (rescued) this.bursts.push({x:this.player.x, y:this.player.y, age:0, label:'Pod safe'});
    const refueled = cells !== this.mission?.cells;
    if (refueled) {
      this.onPowerCollected();
      this.bursts.push({x:this.player.x,y:this.player.y,age:0,label:'+15 fuel'});
    }
    if (this.mission && files !== this.mission.fragments) {
      this.onPowerCollected();
      this.bursts.push({ x:180, y:430, age:0, label: archives[this.mission.fragments-1] });
    }
    if (kills !== this.mission?.combat?.kills || progress !== this.mission?.combat?.progress || files !== this.mission?.fragments || recharge !== Math.ceil(this.mission?.cooldown ?? 0) || refueled || rescued || this.mission?.done || powersChanged || previousSeconds !== Math.floor(this.elapsed) || previousCount !== this.collected) {
      this.publishStats();
    }
  }

  private render(): void {

    this.renderer.drawBackground(this.elapsed);
    if (this.mission?.combat) this.renderer.battle(this.mission.combat);
    if (this.mission?.id === 5) this.renderer.outpost(this.elapsed, this.mission.scanTime, this.player.x, this.player.y);
    if (this.mission?.id === 4) this.renderer.lunar(this.elapsed, this.mission.fuel);
    for (const asteroid of this.asteroids) this.renderer.drawAsteroid(asteroid);
    for (const crystal of this.crystals) this.renderer.drawCrystal(crystal);
    for (const item of this.pickups) this.renderer.drawPower(item);
    for (const burst of this.bursts) this.renderer.drawBurst(burst.x, burst.y, burst.age / 0.45, burst.label);

    if (this.mission?.id === 5 && this.mission.target) this.renderer.archive(this.mission.target);
    else if (this.mission?.target) this.renderer.drawTarget(this.mission.target, this.elapsed, this.mission.id === 4);
    this.renderer.drawPlayer(this.player, this.expires.has('shield'), this.elapsed, this.direction);
  }

  setDirection(direction: number): void {

    this.direction = direction;
  }

  stop(): void {

    this.running = false;

    this.cancelKeyPress();
    this.direction = 0;

    cancelAnimationFrame(this.animationId);
  }

}
