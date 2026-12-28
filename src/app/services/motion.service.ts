import { Injectable } from '@angular/core';
import { Motion } from '@capacitor/motion';
import type { PluginListenerHandle } from '@capacitor/core';

@Injectable()
export class MotionService {
  private listener?: PluginListenerHandle;
  private session = 0;
  private samples: number[] = [];
  private neutral?: number;

  finishCalibration(): boolean {
    if (!this.samples.length) return false;
    this.neutral = this.samples.reduce((sum, angle) => sum + angle, 0) / this.samples.length;
    return true;
  }
  private readonly deadZone = 3;
  private readonly maxTilt = 25;

  async startListening(onMove: (direction: number) => void, sensitivity = 100): Promise<void> {
    const session = ++this.session;
    const previous = this.listener;
    this.listener = undefined;
    await previous?.remove();
    if (session !== this.session) return;

    this.samples = [];
    this.neutral = undefined;
    const listener = await Motion.addListener('orientation', ({ gamma }) => {
      if (session !== this.session || !Number.isFinite(gamma)) return;
      if (this.neutral === undefined) {
        this.samples.push(gamma);
        if (this.samples.length > 30) this.samples.shift();
        return;
      }
      const tilt = gamma - this.neutral;
      const magnitude = Math.max(0, Math.abs(tilt) - this.deadZone);
      const speed = Math.min(1, magnitude * sensitivity / 100 / (this.maxTilt - this.deadZone));
      onMove(Math.sign(tilt) * speed);
    });

    // Navigation may finish before the plugin returns its listener handle.
    if (session !== this.session) await listener.remove();
    else this.listener = listener;
  }

  async stopListening(): Promise<void> {
    ++this.session;
    this.samples = [];
    this.neutral = undefined;
    const listener = this.listener;
    this.listener = undefined;
    await listener?.remove();
  }
}
