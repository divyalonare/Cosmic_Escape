import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import { modes } from '../game/display';
import { defaults, GameSettings } from '../game/models/game-settings';

const key = 'cosmic-escape.settings.v1';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly value = signal<GameSettings>({ ...defaults });
  readonly webMotion=signal(false);
  readonly motionError=signal('');
  readonly native=Capacitor.isNativePlatform();
  readonly android=Capacitor.getPlatform()==='android';
  readonly browserTiltSupported=!this.android && (this.native || window.isSecureContext) && 'DeviceOrientationEvent' in window;
  get steering(){return this.android?this.value().tilt:this.webMotion();}
  async setBrowserTilt(enabled:boolean){
    this.motionError.set('');
    this.webMotion.set(false);
    if(!enabled)return;
    try {
      const api=DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>};
      if(api.requestPermission && await api.requestPermission()!=='granted')throw new Error();
      this.webMotion.set(true);
    }catch{this.motionError.set('Motion access unavailable. Use touch controls.');}
  }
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
      if(modes.includes(saved?.graphics))next.graphics=saved.graphics;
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
