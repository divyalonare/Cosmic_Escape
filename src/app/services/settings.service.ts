import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { defaults, GameSettings } from '../game/models/game-settings';

const key = 'cosmic-escape.settings.v1';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly value = signal<GameSettings>({ ...defaults });
  readonly unavailable = signal(false);
  readonly ready = this.load();
  private queue = this.ready;

  private async load() {
    try {
      const { value } = await Preferences.get({ key });
      if (!value) return;
      const saved = JSON.parse(value);
      const next = { ...defaults };
      for (const field of ['tilt','vibration','effects','voices','music','motionEffects'] as const) {
        if (typeof saved?.[field] === 'boolean') next[field] = saved[field];
      }
      if (Number.isFinite(saved?.sensitivity)) next.sensitivity = Math.max(50, Math.min(200, saved.sensitivity));
      this.value.set(next);
    } catch { this.unavailable.set(true); }
  }

  change(patch: Partial<GameSettings>) {
    this.value.update(current => ({ ...current, ...patch }));
    const value = JSON.stringify(this.value());
    this.queue = this.queue.then(() => Preferences.set({ key, value }))
      .then(() => this.unavailable.set(false)).catch(() => this.unavailable.set(true));
  }
}
