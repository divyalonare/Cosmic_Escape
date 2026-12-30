import { RouterLink } from '@angular/router';
import { kinds, POWERS } from '../../game/entities/power-up';
import { SkyComponent } from '../../components/sky.component';
import { Component, inject, signal } from '@angular/core';
import { HapticsService } from '../../services/haptics.service';
import { IonButton, IonContent } from '@ionic/angular';

@Component({
  selector: 'app-how-to-play',
  imports: [IonContent, IonButton, RouterLink, SkyComponent],
  templateUrl: './how-to-play.page.html',
  styleUrl: './how-to-play.page.scss'
})
export class HowToPlayPage {
  readonly haptics = inject(HapticsService);
  readonly testing = signal(false);
  readonly result = signal('');

  async testVibration(): Promise<void> {
    if (this.testing()) return;
    this.testing.set(true);
    this.result.set('');
    const sent = await this.haptics.play('test');
    if (sent) {
      this.result.set('Feedback requested on ' + this.haptics.platform + '. Did you feel a pulse?');
    }
    setTimeout(() => this.testing.set(false), 500);
  }
  readonly kinds = kinds;
  readonly powers = POWERS;
  readonly descriptions = {
    shield: 'Blocks asteroid damage.',
    magnet: 'Pulls nearby crystals toward you.',
    double: 'Doubles new survival and crystal points.',
    life: 'Restores one life, up to three.',
    slow: 'Halves asteroid speed and spawn rate.'
  };
}
