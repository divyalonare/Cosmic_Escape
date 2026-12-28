import { Combat } from './combat';
import { hitsPlayer } from './engine/collision';
import type { Player } from './entities/player';

import { missions, chapterFinished } from './chapters';
export { missions } from './chapters';

export interface Target {
  x: number; y: number; radius: number; beacon: boolean;
}

export const archives = ['LUNAR-7 roster', 'Project ECLIPSE', 'First contact', 'Evacuation order', 'Subject: Nova Arden'];

export class Mission {
  readonly spec: (typeof missions)[number];
  target?: Target;
  readonly combat?: Combat;
  emp() {
    if (!this.combat || this.cooldown > 0 || this.done) return false;
    this.cooldown = 18;
    this.combat.emp();
    return true;
  }
  fragments = 0;
  scanTime = 0;
  cooldown = 0;

  scan() {
    if (this.id !== 5 || this.done || this.cooldown > 0) return false;
    this.scanTime = 5;
    this.cooldown = 17;
    this.reveal();
    return true;
  }

  private reveal() {
    this.target = {x: 32 + Math.random()*296, y: 142, radius: 18, beacon: false};
  }

  private updateScanner(dt: number, player: Player) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.scanTime = Math.max(0, this.scanTime - dt);
    if (!this.scanTime) {
      this.target = undefined;
      return;
    }
    if (!this.target) return;
    this.target.y += 205 * dt;
    if (hitsPlayer(player, this.target)) {
      this.fragments++;
      this.won = this.fragments === archives.length;
    } else if (this.target.y < 660) return;
    this.target = undefined;
    if (!this.won && this.scanTime >= 2) this.reveal();
  }

  fuel = 60;
  cells = 0;
  rescued = 0;
  won = false;
  damaged = false;
  missed = false;
  remaining: number;
  private next = 1;

  constructor(readonly id: number) {
    if (id === 6 || id === 7) this.combat = new Combat(id === 7);
    this.spec = missions[id - 1];
    this.remaining = this.spec.limit;
  }

  get finale() { return chapterFinished(this.id); }

  get done() { return this.combat?.hp === 0 ? this.won : this.fuel <= 0 || this.won || this.remaining === 0; }

  objective(crystals: number) {
    if (this.combat) return this.combat.boss ? 'Phase ' + this.combat.phase + '/4' : 'Drones ' + this.combat.kills + '/15';
    if (this.id === 5) return 'Files ' + this.fragments + '/5';
    if (this.id === 4) return 'Cells ' + this.cells + '/5';
    if (this.id === 1) return 'Escape';
    if (this.id === 2) return 'Pods ' + this.rescued + '/3';
    return crystals < 4 ? 'Charge ' + crystals + '/4' : 'Catch beacon';
  }

  update(dt: number, elapsed: number, player: Player, crystals: number, shield = false) {
    this.remaining = Math.max(0, this.spec.limit - Math.floor(elapsed));
    if (!player.lives) return;
    if (this.id === 1) {
      this.won = this.remaining === 0;
      return;
    }
    if (elapsed > this.spec.limit && this.id !== 4 && this.combat?.hp !== 0) return;
    if (this.combat) {
      this.cooldown = Math.max(0,this.cooldown-dt);
      const before = player.lives;
      this.combat.update(dt,player,shield);
      if (player.lives < before) this.damaged = true;
      this.won = this.combat.victory && player.lives > 0;
      return;
    }
    if (this.id === 5) return this.updateScanner(dt, player);
    const lunar = this.id === 4;
    if (lunar) {
      this.fuel = Math.max(0, this.fuel - dt * 1.5);
      if (!this.fuel) return;
      if (this.remaining === 0) {
        this.won = this.cells >= 5;
        return;
      }
    }
    const beacon = this.id === 3;
    if (beacon && crystals < 4) return;
    if (!this.target && elapsed >= this.next) {
      this.target = { x: 38 + Math.random() * 284, y: -18, radius: 18, beacon };
    }
    const item = this.target;
    if (!item) return;
    item.y += 146 * dt;
    const caught = hitsPlayer(player, item);
    if (!caught && item.y <= 660) return;
    if (caught) {
      if (lunar) {
        this.cells++;
        this.fuel = Math.min(100, this.fuel + 15);
      } else if (!beacon) this.rescued++;
      this.won = beacon || this.rescued === 3;
    } else this.missed = true;
    this.target = undefined;
    this.next = elapsed + .6;
  }
}
