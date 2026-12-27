import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { LEVELS } from '../game/game-config';
import type { PlayerRecords } from '../game/models/game-state';
import type { FlightStats } from '../game/engine/game-engine';

const key = 'cosmic-escape.records.v1';
const empty: PlayerRecords = { highScore: 0, highestLevel: 0, totalGames: 0, totalCrystals: 0, longestSurvival: 0 };

@Injectable({ providedIn: 'root' })
export class StorageService {
  readonly records = signal(empty);
  readonly unavailable = signal(false);
  private readonly ready = this.load();
  private writes = Promise.resolve();

  private async load() {
    try {
      const { value } = await Preferences.get({ key });
      if (!value) return;
      const saved = JSON.parse(value);
      const valid = { ...empty };
      for (const field of Object.keys(empty) as (keyof PlayerRecords)[]) {
        if (Number.isSafeInteger(saved?.[field]) && saved[field] >= 0) valid[field] = saved[field];
      }
      valid.highestLevel = Math.min(valid.highestLevel, LEVELS.length);
      this.records.set(valid);
    } catch {
      this.unavailable.set(true);
    }
  }

  async record(stats: FlightStats): Promise<boolean> {
    await this.ready;
    const old = this.records();
    const next = {
      highScore: Math.max(old.highScore, stats.score),
      highestLevel: Math.max(old.highestLevel, stats.level),
      totalGames: old.totalGames + 1,
      totalCrystals: old.totalCrystals + stats.crystals,
      longestSurvival: Math.max(old.longestSurvival, stats.seconds)
    };
    this.records.set(next);
    // Keep in-memory records playable if the device denies storage access.
    this.writes = this.writes.then(async () => {
      if (!this.unavailable()) await Preferences.set({ key, value: JSON.stringify(next) });
    }).catch(() => this.unavailable.set(true));
    await this.writes;
    return stats.score > old.highScore;
  }
}
