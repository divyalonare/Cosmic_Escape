import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

const pulseMs = {
  crystal: 100,
  power: 150,
  damage: 250,
  record: 300,
  end: 400,
  test: 500
};

@Injectable({ providedIn: 'root' })
export class HapticsService {
  readonly platform = Capacitor.getPlatform();
  readonly error = signal('');

  async play(event: keyof typeof pulseMs): Promise<boolean> {
    try {
      if (!Capacitor.isPluginAvailable('Haptics')) {
        throw new Error('Haptics plugin unavailable on ' + this.platform);
      }
      if (this.platform !== 'ios') {
        await Haptics.vibrate({ duration: pulseMs[event] });
      } else if (event === 'record' || event === 'end') {
        await Haptics.notification({ type: event === 'record' ? NotificationType.Success : NotificationType.Error });
      } else {
        const style = event === 'crystal' ? ImpactStyle.Light : event === 'power' ? ImpactStyle.Medium : ImpactStyle.Heavy;
        await Haptics.impact({ style });
      }
      this.error.set('');
      return true;
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      this.error.set('Vibration failed (' + event + '): ' + reason);
      console.warn('Cosmic Escape vibration', event, err);
      return false;
    }
  }
}
